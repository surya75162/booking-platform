import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';

interface LocationMapProps {
  businessName: string;
  address: string;
  quotaExceeded: boolean;
}

interface ResolvedPlace {
  lat: number;
  lng: number;
  formattedAddress: string;
  displayName: string;
}

const DIRECTIONS_URL =
  'https://www.google.com/maps/dir/?api=1&destination=VWVG%2B4WJ%2C+Sirvallur+Road%2C+Devapandalam%2C+Tamil+Nadu+606402%2C+India';

const MAPS_VIEW_URL =
  'https://www.google.com/maps/search/?api=1&query=VWVG%2B4WJ%2C+Sirvallur+Road%2C+Devapandalam%2C+Tamil+Nadu+606402%2C+India';

function DevapandalamMapCanvas({
  businessName,
  address,
}: {
  businessName: string;
  address: string;
}) {
  const status = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);
  const [lookupError, setLookupError] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!placesLib || fetchedRef.current) return;
    fetchedRef.current = true;

    let cancelled = false;
    const lookupLocation = async () => {
      try {
        const { Place } = placesLib;
        const primary = await Place.searchByText({
          textQuery: address,
          fields: ['location', 'formattedAddress', 'displayName'],
          maxResultCount: 1,
        });

        let found = primary.places?.[0];
        if (!found?.location) {
          const fallback = await Place.searchByText({
            textQuery: 'Devapandalam, Tamil Nadu 606402, India',
            fields: ['location', 'formattedAddress', 'displayName'],
            maxResultCount: 1,
          });
          found = fallback.places?.[0];
        }

        if (!cancelled && found?.location) {
          setResolved({
            lat: found.location.lat(),
            lng: found.location.lng(),
            formattedAddress: found.formattedAddress || address,
            displayName: found.displayName || businessName,
          });
        } else if (!cancelled) {
          setLookupError(true);
        }
      } catch (err) {
        const msg = String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setLookupError(true);
        }
      }
    };

    lookupLocation();
    return () => {
      cancelled = true;
    };
  }, [placesLib, address, businessName]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE || lookupError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#14243A] p-8 text-center text-[#F7F5F0]">
        <MapPin className="mb-3 h-7 w-7 text-[#C5A46D]" />
        <p className="font-serif text-xl">{businessName}</p>
        <p className="mt-2 max-w-md text-sm text-[#F7F5F0]/80">{address}</p>
        <a
          href={DIRECTIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 border border-[#C5A46D] px-5 py-2.5 text-sm font-medium text-[#F7F5F0] transition-colors hover:bg-[#C5A46D] hover:text-[#14243A]"
        >
          <Navigation className="h-4 w-4" />
          Open in Google Maps
        </a>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#14243A]/5 text-sm text-[#14243A]/70">
        Loading verified Devapandalam location map...
      </div>
    );
  }

  const center = { lat: resolved.lat, lng: resolved.lng };

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      defaultCenter={center}
      center={center}
      defaultZoom={15}
      gestureHandling="cooperative"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      className="h-full w-full"
    >
      <AdvancedMarker position={center} onClick={() => setInfoOpen(true)} title={businessName}>
        <Pin background="#14243A" borderColor="#C5A46D" glyphColor="#F7F5F0" />
      </AdvancedMarker>
      {infoOpen && (
        <InfoWindow position={center} onCloseClick={() => setInfoOpen(false)}>
          <div className="max-w-[230px] p-1 text-[#252525]">
            <p className="font-serif text-sm font-semibold text-[#14243A]">{businessName}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#252525]/80">{address}</p>
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#14243A] underline"
            >
              Get Directions
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}

export function LocationMap({ businessName, address, quotaExceeded }: LocationMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey || quotaExceeded) {
    return (
      <div className="flex h-[380px] w-full flex-col items-center justify-center border border-[#14243A]/15 bg-[#14243A] p-8 text-center text-[#F7F5F0] md:h-[440px]">
        <MapPin className="mb-3 h-7 w-7 text-[#C5A46D]" />
        <p className="font-serif text-xl">{businessName}</p>
        <p className="mt-2 max-w-md text-sm text-[#F7F5F0]/80">{address}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={DIRECTIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#C5A46D] px-5 py-2.5 text-sm font-medium text-[#14243A] transition-colors hover:bg-[#d4b684]"
          >
            <Navigation className="h-4 w-4" />
            Get Directions
          </a>
          <a
            href={MAPS_VIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-[#F7F5F0]/30 px-5 py-2.5 text-sm font-medium text-[#F7F5F0] transition-colors hover:border-[#C5A46D]"
          >
            View on Google Maps
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[380px] w-full overflow-hidden border border-[#14243A]/15 bg-[#F7F5F0] md:h-[440px]">
      <APIProvider apiKey={apiKey} libraries={['places', 'marker']} language="en" region="IN">
        <DevapandalamMapCanvas businessName={businessName} address={address} />
      </APIProvider>
    </div>
  );
}

export { DIRECTIONS_URL, MAPS_VIEW_URL };
