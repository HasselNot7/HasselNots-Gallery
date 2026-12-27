"use client";

import dynamic from "next/dynamic";

const MapClient = dynamic(() => import("@/components/MapClient"), {
  ssr: false,
  loading: () => (
    <div className="w-full aspect-[3/1] bg-surface-container-low border border-border-subtle flex items-center justify-center">
      <span className="text-metadata-sm text-outline uppercase">Loading map...</span>
    </div>
  ),
});

export default function PhotoMapWrapper({
  latitude,
  longitude,
  title,
  thumbnail,
  width,
  height,
  camera,
  photoId,
  location,
  shootTime,
  focalLength,
  aperture,
  lensModel,
}: {
  latitude: number;
  longitude: number;
  title: string;
  thumbnail: string;
  width?: number;
  height?: number;
  camera: string;
  photoId: number;
  location?: string;
  shootTime?: string;
  focalLength?: string;
  aperture?: string;
  lensModel?: string;
}) {
  return (
    <MapClient
      markers={[
        {
          id: photoId,
          latitude,
          longitude,
          title,
          thumbnail,
          width,
          height,
          camera,
          location,
          shoot_time: shootTime,
          focal_length: focalLength,
          aperture,
          lens_model: lensModel,
        },
      ]}
      center={[latitude, longitude]}
    />
  );
}
