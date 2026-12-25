import {
  fetchAlbums,
  fetchEquipmentStats,
  fetchGeotaggedPhotos,
  fetchPhotos,
  fetchSettings,
  fetchSpotlight,
  hudDecorationsEnabled,
  isOn,
} from "@/lib/api-server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroSection from "@/components/HeroSection";
import HomeShowcase from "@/components/HomeShowcase";

function isDarkHex(hex?: string): boolean {
  if (!hex) return true;
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return true;
  const r = parseInt(m[1], 16) / 255;
  const g = parseInt(m[2], 16) / 255;
  const b = parseInt(m[3], 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

export default async function HomePage() {
  const [settings, spotlight, photoPage, albums, geotagged, equipment] = await Promise.all([
    fetchSettings().catch(() => null),
    fetchSpotlight().catch(() => null),
    fetchPhotos(true, 0, 8).catch(() => ({ items: [], total: 0 })),
    fetchAlbums().catch(() => []),
    fetchGeotaggedPhotos().catch(() => []),
    fetchEquipmentStats(),
  ]);

  // 按地点名聚合城市数与热门城市（复用与足迹页一致的 location_name 口径）
  const cityMap = new Map<string, number>();
  for (const p of geotagged) {
    const loc = (p.location_name || "").trim();
    if (!loc) continue;
    cityMap.set(loc, (cityMap.get(loc) ?? 0) + 1);
  }
  const cities = Array.from(cityMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const totalPhotos = spotlight?.total || photoPage.total;
  const showShader = isOn(settings?.show_hero_shader);
  const heroDark = showShader && isDarkHex(settings?.bg_base);
  const parsedAutoplay = Number.parseInt(settings?.hero_autoplay_sec || "7", 10);
  const heroAutoplaySec = Number.isFinite(parsedAutoplay) ? Math.max(0, Math.min(15, parsedAutoplay)) : 7;
  const parsedDeck = Number.parseInt(settings?.hero_deck_count || "5", 10);
  const heroDeckCount = Number.isFinite(parsedDeck) ? Math.max(1, Math.min(8, parsedDeck)) : 5;

  return (
    <>
      <Navbar heroOverlay heroDark={heroDark} />
      <main>
        <HeroSection
          heroTitle={settings?.hero_title}
          heroDescription={settings?.hero_description}
          heroIcon={settings?.hero_icon}
          heroIconUrl={settings?.hero_icon_url}
          sideLabel={settings?.hero_side_label}
          sideBrand={settings?.hero_side_brand}
          showDecorations={hudDecorationsEnabled(settings)}
          showShader={showShader}
          autoplaySec={heroAutoplaySec}
          deckCount={heroDeckCount}
          spotlight={spotlight}
          featuredPhotos={photoPage.items}
          stats={{
            totalPhotos,
            cityCount: cities.length,
            gearCount: equipment.gear.length,
          }}
          shaderColors={{
            color1: settings?.bg_color1,
            color2: settings?.bg_color2,
            color3: settings?.bg_color3,
            color4: settings?.bg_color4,
            color5: settings?.bg_color5,
            color6: settings?.bg_color6,
            base: settings?.bg_base,
            gradientSize: settings?.hero_gradient_size ? parseFloat(settings.hero_gradient_size) : undefined,
            gradientCount: settings?.hero_gradient_count ? parseFloat(settings.hero_gradient_count) : undefined,
            speed: settings?.hero_speed ? parseFloat(settings.hero_speed) : undefined,
            color1Weight: settings?.hero_color1_weight ? parseFloat(settings.hero_color1_weight) : undefined,
            color2Weight: settings?.hero_color2_weight ? parseFloat(settings.hero_color2_weight) : undefined,
            grainEnabled: isOn(settings?.show_hero_grain),
            grainIntensity: settings?.hero_grain_intensity ? parseFloat(settings.hero_grain_intensity) : undefined,
          }}
        />
        <HomeShowcase
          photos={photoPage.items}
          totalPhotos={totalPhotos}
          albums={albums}
          cities={cities}
          equipment={equipment}
          blueprints={{
            footprintsMode: settings?.home_footprints_blueprint_mode,
            footprintsLandmarks: settings?.home_footprints_landmarks,
            equipmentBlueprint: settings?.home_equipment_blueprint,
            equipmentBrand: settings?.home_equipment_blueprint_brand,
            equipmentFocal: settings?.home_equipment_blueprint_focal,
            equipmentAperture: settings?.home_equipment_blueprint_aperture,
            opacity: settings?.home_blueprint_opacity,
          }}
        />
      </main>
      <Footer />
    </>
  );
}
