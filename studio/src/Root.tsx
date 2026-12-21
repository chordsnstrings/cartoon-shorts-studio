import React from "react";
import { Composition } from "remotion";
import { HotpotShort, HOTPOT_FRAMES } from "./videos/hotpot/Short";
import { OrbitShort, ORBIT_FRAMES } from "./videos/orbit/Short";
import { SkyclueShort, SKYCLUE_FRAMES } from "./videos/skyclue/Short";
import { FinnishShort, FINNISH_FRAMES } from "./videos/finnish/Short";
import { FloppyShort, FLOPPY_FRAMES } from "./videos/floppy/Short";
import { TidyShort, TIDY_FRAMES } from "./videos/tidy/Short";
import { ButterShort, BUTTER_FRAMES } from "./videos/butter/Short";
import { DroneShort, DRONE_FRAMES } from "./videos/drone/Short";
import { KeiShort, KEI_FRAMES } from "./videos/kei/Short";
import { CatchShort, CATCH_FRAMES } from "./videos/catch/Short";
import { BargeShort, BARGE_FRAMES } from "./videos/barge/Short";
import { AwardsShort, AWARDS_FRAMES } from "./videos/awards/Short";
import { OutageShort, OUTAGE_FRAMES } from "./videos/outage/Short";
import { TrolleyShort, TROLLEY_FRAMES } from "./videos/trolley/Short";
import { GlitchShort, GLITCH_FRAMES } from "./videos/glitch/Short";
import { MirrorShort, MIRROR_FRAMES } from "./videos/mirror/Short";
import { RealityShort, REALITY_FRAMES } from "./videos/reality/Short";
import { MercuryShort, MERCURY_FRAMES } from "./videos/mercury/Short";
import { PizzaShort, PIZZA_FRAMES } from "./videos/pizza/Short";
import { DuoShort, DUO_FRAMES } from "./videos/duo/Short";
import { FoldsShort, FOLDS_FRAMES } from "./videos/folds/Short";
import { RemoteShort, REMOTE_FRAMES } from "./videos/remote/Short";
import { DeliveryShort, DELIVERY_FRAMES } from "./videos/delivery/Short";
import { FiredogShort, FIREDOG_FRAMES } from "./videos/firedog/Short";
import { MillionShort, MILLION_FRAMES } from "./videos/million/Short";
import { PlanetShort, PLANET_FRAMES } from "./videos/planet/Short";
import { ClipperShort, CLIPPER_FRAMES } from "./videos/clipper/Short";
import { MarketShort, MARKET_FRAMES } from "./videos/market/Short";
import { GrenadeShort, GRENADE_FRAMES } from "./videos/grenade/Short";
import { GarageShort, GARAGE_FRAMES } from "./videos/garage/Short";
import { EmmaShort, EMMA_FRAMES } from "./videos/emma/Short";
import { FlipShort, FLIP_FRAMES } from "./videos/flip/Short";
import { DegreeShort, DEGREE_FRAMES } from "./videos/degree/Short";
import { StubbornShort, STUBBORN_FRAMES } from "./videos/stubborn/Short";
import { ShopsShort, SHOPS_FRAMES } from "./videos/shops/Short";
import { ConcertShort, CONCERT_FRAMES } from "./videos/concert/Short";
import { SkatesShort, SKATES_FRAMES } from "./videos/skates/Short";
import { ArcadeShort, ARCADE_FRAMES } from "./videos/arcade/Short";
import { BeachcabShort, BEACHCAB_FRAMES } from "./videos/beachcab/Short";
import { HoloShort, HOLO_FRAMES } from "./videos/holo/Short";
import { BoilShort, BOIL_FRAMES } from "./videos/boil/Short";
import { TetherShort, TETHER_FRAMES } from "./videos/tether/Short";
import { RallyShort, RALLY_FRAMES } from "./videos/rally/Short";
import { WeddingShort, WEDDING_FRAMES } from "./videos/wedding/Short";
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="HotpotShort" component={HotpotShort} durationInFrames={HOTPOT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="OrbitShort" component={OrbitShort} durationInFrames={ORBIT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SkyclueShort" component={SkyclueShort} durationInFrames={SKYCLUE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FloppyShort" component={FloppyShort} durationInFrames={FLOPPY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TidyShort" component={TidyShort} durationInFrames={TIDY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ButterShort" component={ButterShort} durationInFrames={BUTTER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DroneShort" component={DroneShort} durationInFrames={DRONE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KeiShort" component={KeiShort} durationInFrames={KEI_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CatchShort" component={CatchShort} durationInFrames={CATCH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BargeShort" component={BargeShort} durationInFrames={BARGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AwardsShort" component={AwardsShort} durationInFrames={AWARDS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="OutageShort" component={OutageShort} durationInFrames={OUTAGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TrolleyShort" component={TrolleyShort} durationInFrames={TROLLEY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GlitchShort" component={GlitchShort} durationInFrames={GLITCH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MirrorShort" component={MirrorShort} durationInFrames={MIRROR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RealityShort" component={RealityShort} durationInFrames={REALITY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MercuryShort" component={MercuryShort} durationInFrames={MERCURY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DeliveryShort" component={DeliveryShort} durationInFrames={DELIVERY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FiredogShort" component={FiredogShort} durationInFrames={FIREDOG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MillionShort" component={MillionShort} durationInFrames={MILLION_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PlanetShort" component={PlanetShort} durationInFrames={PLANET_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ClipperShort" component={ClipperShort} durationInFrames={CLIPPER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MarketShort" component={MarketShort} durationInFrames={MARKET_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FinnishShort" component={FinnishShort} durationInFrames={FINNISH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PizzaShort" component={PizzaShort} durationInFrames={PIZZA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GrenadeShort" component={GrenadeShort} durationInFrames={GRENADE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EmmaShort" component={EmmaShort} durationInFrames={EMMA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GarageShort" component={GarageShort} durationInFrames={GARAGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ShopsShort" component={ShopsShort} durationInFrames={SHOPS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ConcertShort" component={ConcertShort} durationInFrames={CONCERT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SkatesShort" component={SkatesShort} durationInFrames={SKATES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FlipShort" component={FlipShort} durationInFrames={FLIP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DuoShort" component={DuoShort} durationInFrames={DUO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FoldsShort" component={FoldsShort} durationInFrames={FOLDS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RemoteShort" component={RemoteShort} durationInFrames={REMOTE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ArcadeShort" component={ArcadeShort} durationInFrames={ARCADE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="StubbornShort" component={StubbornShort} durationInFrames={STUBBORN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DegreeShort" component={DegreeShort} durationInFrames={DEGREE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HoloShort" component={HoloShort} durationInFrames={HOLO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BoilShort" component={BoilShort} durationInFrames={BOIL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TetherShort" component={TetherShort} durationInFrames={TETHER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RallyShort" component={RallyShort} durationInFrames={RALLY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WeddingShort" component={WeddingShort} durationInFrames={WEDDING_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BeachcabShort" component={BeachcabShort} durationInFrames={BEACHCAB_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
