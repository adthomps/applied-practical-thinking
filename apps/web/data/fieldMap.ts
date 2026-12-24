/**
 * Field map data: hikes, drone flight spots and key points shown on the Visual Gallery Maps tab.
 *
 * This repository is public. Leave out anything that should not be: routes from home, places not
 * visited yet, and wildlife sightings. Recorded hikes have the first and last 200 m removed.
 */
export type FieldMapLayer = "hike" | "flight" | "point";

export interface FieldRoute {
  id: string;
  layer: "hike";
  title: string;
  location: string;
  /** Local date of the hike, yyyy-mm-dd. */
  date?: string;
  /** Totals of the whole recorded hike, including the trimmed start and end. */
  distanceMi?: number;
  climbFt?: number;
  durationMin?: number;
  /** One or more encoded lines; see decodeLine in lib/fieldMap.ts. */
  lines: string[];
}

export interface FieldPlace {
  id: string;
  layer: "flight" | "point";
  title: string;
  location: string;
  lon: number;
  lat: number;
  note?: string;
  youtubeId?: string;
}

export type FieldItem = FieldRoute | FieldPlace;

export const fieldRoutes: FieldRoute[] = [
  {
    id: "ridge-trail-may-2026",
    layer: "hike",
    title: "Ridge Trail Scouting",
    location: "La Quinta Cove, CA",
    date: "2026-05-12",
    distanceMi: 2.6,
    climbFt: 509,
    durationMin: 101,
    lines: [
      "yqstGvrgmWGrFwC1EO_BcDO9BiBRc7BsC5B0BhDwBhBKjCmBxBlCNsCKoB1B1BtBP7BfXIvB7B9DeKuBiEYKL0CgBGoB0BkC_BG_E-B3CuFpFSzCkBVIrB2B7BlBaRkC3BgCD2BvHiIJ8BSoBRgC3BqB3BwC1BiEvBkB3BkDbKrD8DFoCRLGWTH3CiGRmLbKBgB9CuDFqC1C0DTiIuC0GN4CCqKRqCO8CTGDe2BwCuDuBR-BtCNbShByD",
    ],
  },
  {
    id: "selfie-rock-oasis-dec-2025",
    layer: "hike",
    title: "Selfie Rock and Oasis Mountain Hike",
    location: "La Quinta Cove, CA",
    date: "2025-12-27",
    distanceMi: 1.5,
    climbFt: 188,
    durationMin: 84,
    lines: [
      "-kstG9x-lWSnBgBPoCSI3BBT1DrBlBvBKVjBIgBNQjBJnDSjCO3M9BhERlEY3GwCnDO7CNkD1CyDTqHQ2CiCyERwG9BiBtBlBxDkCqBmF8DyFQDjH8G",
    ],
  },
  {
    id: "oasis-mountain-dec-2025",
    layer: "hike",
    title: "Oasis Mountain Hike and Climb",
    location: "La Quinta Cove, CA",
    date: "2025-12-23",
    distanceMi: 1.3,
    climbFt: 287,
    durationMin: 62,
    lines: [
      "y0rtGxl-lWhH8CHTrBH1DoBxBXOkBTlBxC9BjDtFoBtBEzBwBCcVSMwEtD0BYkByB0E2DkEewEpBXgDlBHBfaErBAnEiCtGbKOiFS6E5BHyBQK",
    ],
  },
  {
    id: "selfie-rock-ridge-dec-2025",
    layer: "hike",
    title: "Selfie Rock and Ridge Trail Scouting",
    location: "La Quinta Cove, CA",
    date: "2025-12-21",
    distanceMi: 1.1,
    climbFt: 389,
    durationMin: 71,
    lines: [
      "0kstGn--lWMhMOtBrClGQnJ4CxDGvCsBhByBnDeVK5KwDrHOEIlBkBRY7BkD1CU1B",
    ],
  },
  {
    id: "quarry-overlook-dec-2025",
    layer: "hike",
    title: "Quarry Overlook Hike",
    location: "La Quinta Cove, CA",
    date: "2025-12-20",
    distanceMi: 3.6,
    climbFt: 752,
    durationMin: 162,
    lines: [
      "y0rtGxx8lWhBcRlBtBEXmBvBaS0BT5BzDSHoCzCDL4BMcLZW5BNP7EjBtCKrDRSGtDqDpBSnBRRctBD7BwCrBDPoD9B2BDuBjBjBhBKE0CjEsFrBbRMXqBKaRsBxBhBhBIzBhBdGK-DT0GWkBC6BnByBJ4BfAFmBa2EuBuCuBkBA-DNUMMlC4FnBElC0CrCJnB6BMAjBvBIwBwBGAQhBjBKWSNQrB2CEuC7CUEgClEMvGrCvCrB9FqBdFX6B_ChB7CWtKoBjBQ5D0BvBGjBRuBnBeVoEZY4EmCkB7DmCW4C7DiB_BDtCgCoBM7BkBLkC-BY6BUDWkBkDwBHJelBnBITc7D9CsB_BiBPSzBmCXEbfzBgBXMzBwBNKdoBO4BxBkBDajBuDG2FwB6BF6BgCkCdJTQxBTtBeZYMgB1B6BiB0EpB",
    ],
  },
  {
    id: "lost-wedding-ring-dec-2025",
    layer: "hike",
    title: "Lost Wedding Ring Canyon Hike",
    location: "La Quinta Cove, CA",
    date: "2025-12-19",
    distanceMi: 2.1,
    climbFt: 263,
    durationMin: 111,
    lines: [
      "0jstG_rgmWLrExBrEgB3E1BvExBlCxHjF9CrFeJTZnBHDhBjBHnBc",
      "wxrtGvshmWJFWOFT2BHU6B6BoCFUyBwBeiC-BYiBsBFVYK-DmDsBqC4CnBoCA1BHpDuB6B8EjBwE2BiFWwHFqLdgJS8C-B6ENkCB0KPiCM2CViB4B4CoDsBN-B1CRhC4E",
    ],
  },
  {
    id: "bike-trail-may-2023",
    layer: "hike",
    title: "Bike Trail Hike",
    location: "La Quinta Cove, CA",
    date: "2023-05-23",
    distanceMi: 4.0,
    climbFt: 640,
    durationMin: 164,
    lines: [
      "w1rtG7x8lW9BmBVrBjBXJpBrHf_K0BpCiBnI4B9D4DzGE9EsB3E2CnFFrDczCkB5BsCvBY3BrBJ3EhBlCRDMO3EqDIqC3BLjBYV2B1GzCkBoC4BCOuBiBMmB2BKqBxBGGajBJ3B7DlBKfbDoBVXBiBtBhBrCBZ1BjBSSSfDtBjCdHWtBL3BjBH5EsBCxCpBPK9BmB5BhBxDAjDNDkClBgDAzCCvCmBkClB-CAnDE5BiB5CzB3BFLR4BxBjBnBnBIjBdnBABX0CnDQQFZiBhC0B9BCkB-BbOdTnCuCCoBcsCpCgCdWpCmH1FkEX4DyBsCB6F2DyDR2BkD-O6HuCkCuCgByGuEqEqFiHyBgHQiKzBmCqByDayBHiCuC2BhB",
    ],
  },
  {
    id: "living-desert-loop",
    layer: "hike",
    title: "The Living Desert Loop",
    location: "Palm Desert, CA",
    lines: [
      "6j2tG5jpmWarB2CuCsDsHlBBnB8EhBAjBsBf8EhD8DK4GnC4EK2CjCuDC8EZGrB2BpCsJcwDvC8DjCkGjBiGhEsErBAzBkB3D4Da2ERwBA-E3CkClBuExGqI1CmF_GyJ3B8ELwD1ByC5BSC2BcqBHmChDiD9BCXiE5B-B_BE5BuDhBORmCvB6BAkB7BkBCyBzBQRgB3BkECiBiBsBDwC0BSsBNmEsCjBiB3BRxBUmDoByBF0CqCsBdFpCUjBwBbkBcIqBgDJG8CYsBNsBiCkB2CLiB2CuCMaXuC2BoEAmBSsDHqB7BO3BWNgB5CsDrB4BvBR1BsB3CJ1CsBxBK_CFtEzBxBMtF0Bb2CtDCtBehBQnCqBD4BtBClCiChDoCrGCjG1BXFlCjDtCXHbYXPA3Ca1BpBnBF5CsB1BiCVHpCcrCkGrFI7B8BJGaRCAgBYAsB2DOGHdqBBYgBK5BTNkDrGMlEiDxFyCjKxDpDNhCoBlDvCHrBUxCVhBrBQrC0BtB0BlDFnEkBhCY1E0FpHuB9DdxEjBpBBxE3C3CrB7CR3CiB1DLxBiB3EmBCrDrH1CtCZsB",
    ],
  },
];

export const fieldPlaces: FieldPlace[] = [
  { id: "flight-bear-creek-1", layer: "flight", title: "Bear Creek 1", location: "La Quinta, CA", lon: -116.32084, lat: 33.66136, note: "Drone training and testing ground." },
  { id: "flight-wash", layer: "flight", title: "Wash", location: "La Quinta, CA", lon: -116.31958, lat: 33.64756 },
  { id: "flight-parking-mountains", layer: "flight", title: "Parking Mountains", location: "La Quinta, CA", lon: -116.3047, lat: 33.64913 },
  { id: "flight-boo-hoff-canyon", layer: "flight", title: "Boo Hoff Canyon", location: "La Quinta, CA", lon: -116.31315, lat: 33.62534 },
  { id: "flight-cove-to-lake-canyon-1", layer: "flight", title: "Cove to Lake Canyon 1", location: "La Quinta, CA", lon: -116.30275, lat: 33.63364 },
  { id: "flight-rock-garden", layer: "flight", title: "Rock Garden", location: "La Quinta, CA", lon: -116.30817, lat: 33.64553 },
  { id: "flight-pga-west-lower", layer: "flight", title: "PGA West Lower", location: "La Quinta, CA", lon: -116.31361, lat: 33.677, note: "Pete Dye Mountain Course." },
  { id: "flight-quarry-and-lake-cahuilla", layer: "flight", title: "Quarry and Lake Cahuilla", location: "La Quinta, CA", lon: -116.28255, lat: 33.62917 },
  { id: "flight-cove-to-lake-canyon-2", layer: "flight", title: "Cove to Lake Canyon 2", location: "La Quinta, CA", lon: -116.30113, lat: 33.6332 },
  { id: "flight-water-tower-2", layer: "flight", title: "Water Tower 2", location: "La Quinta, CA", lon: -116.30753, lat: 33.63623 },
  { id: "flight-boo-hoff-and-bear-creek-trail-2", layer: "flight", title: "Boo Hoff and Bear Creek Trail 2", location: "La Quinta, CA", lon: -116.31306, lat: 33.63285 },
  { id: "flight-lwr-canyon-trail-watering-hole-1", layer: "flight", title: "LWR Canyon Trail: Watering Hole 1", location: "La Quinta, CA", lon: -116.32755, lat: 33.65032 },
  { id: "flight-lwr-canyon-trail-2", layer: "flight", title: "LWR Canyon Trail 2", location: "La Quinta, CA", lon: -116.32743, lat: 33.64945 },
  { id: "flight-bear-creek-2", layer: "flight", title: "Bear Creek 2", location: "La Quinta, CA", lon: -116.31952, lat: 33.65314 },
  { id: "flight-lwr-canyon-trail-1", layer: "flight", title: "LWR Canyon Trail 1", location: "La Quinta, CA", lon: -116.3224, lat: 33.65018 },
  { id: "flight-lwr-canyon-trail-selfie-rock", layer: "flight", title: "LWR Canyon Trail: Selfie Rock", location: "La Quinta, CA", lon: -116.32621, lat: 33.64962 },
  { id: "flight-lwr-canyon-trail-3", layer: "flight", title: "LWR Canyon Trail 3", location: "La Quinta, CA", lon: -116.33219, lat: 33.64787 },
  { id: "flight-lwr-canyon-trail-watering-hole-2", layer: "flight", title: "LWR Canyon Trail: Watering Hole 2", location: "La Quinta, CA", lon: -116.33357, lat: 33.64628 },
  { id: "flight-oasis-mountain-the-nose", layer: "flight", title: "Oasis Mountain: The Nose", location: "La Quinta, CA", lon: -116.31763, lat: 33.6474 },
  { id: "flight-oasis-mountain", layer: "flight", title: "Oasis Mountain", location: "La Quinta, CA", lon: -116.31753, lat: 33.6455 },
  { id: "flight-pga-west-upper-overlook", layer: "flight", title: "PGA West Upper Overlook", location: "La Quinta, CA", lon: -116.31917, lat: 33.67946, note: "Overlook of the Pete Dye Mountain Course." },
  { id: "flight-maze", layer: "flight", title: "Maze", location: "La Quinta, CA", lon: -116.31374, lat: 33.64731, note: "Flown May 6, 2023 with a DJI Mavic 3.", youtubeId: "kWKDWjTdjNo" },
  { id: "flight-lake-canyon-caves", layer: "flight", title: "Lake Canyon Caves", location: "La Quinta, CA", lon: -116.30254, lat: 33.63368 },
  { id: "flight-boo-hoff-and-bear-creek-trail-1", layer: "flight", title: "Boo Hoff and Bear Creek Trail 1", location: "La Quinta, CA", lon: -116.31088, lat: 33.63877, note: "Boo Hoff Trail and Bear Creek Trail loop." },
  { id: "flight-boo-hoff-and-bear-creek-loop-1", layer: "flight", title: "Boo Hoff and Bear Creek Loop 1", location: "La Quinta, CA", lon: -116.31886, lat: 33.63954 },
  { id: "flight-channel", layer: "flight", title: "Channel", location: "La Quinta, CA", lon: -116.32601, lat: 33.64663 },
  { id: "flight-quarry-overlook-trail", layer: "flight", title: "Quarry Overlook Trail", location: "La Quinta, CA", lon: -116.3022, lat: 33.63858 },
  { id: "flight-quarry-overlook-point", layer: "flight", title: "Quarry Overlook Point", location: "La Quinta, CA", lon: -116.29826, lat: 33.63752 },
  { id: "flight-boo-hoff-and-bear-creek-loop-2", layer: "flight", title: "Boo Hoff and Bear Creek Loop 2", location: "La Quinta, CA", lon: -116.32281, lat: 33.63531 },
  { id: "flight-pga-west-watering-hole", layer: "flight", title: "PGA West: Watering Hole", location: "La Quinta, CA", lon: -116.32244, lat: 33.67612 },
  { id: "flight-bear-creek-trail-caves", layer: "flight", title: "Bear Creek Trail: Caves", location: "La Quinta, CA", lon: -116.32544, lat: 33.63442 },
  { id: "flight-boo-hoff-and-bear-creek-loop-4", layer: "flight", title: "Boo Hoff and Bear Creek Loop 4", location: "La Quinta, CA", lon: -116.31615, lat: 33.62921 },
  { id: "flight-boo-hoff-and-bear-creek-loop-3", layer: "flight", title: "Boo Hoff and Bear Creek Loop 3", location: "La Quinta, CA", lon: -116.32346, lat: 33.63128, note: "Flown May 12 and 15, 2023 with a DJI Mavic 3.", youtubeId: "ISVVpKzBUpo" },
  { id: "flight-matterhorn-mountain", layer: "flight", title: "Matterhorn Mountain", location: "La Quinta, CA", lon: -116.31014, lat: 33.63175 },
  { id: "flight-mountain-bike-trail", layer: "flight", title: "Mountain Bike Trail", location: "La Quinta, CA", lon: -116.30721, lat: 33.63191 },
  { id: "flight-lwr-canyon-trail-4", layer: "flight", title: "LWR Canyon Trail 4", location: "La Quinta, CA", lon: -116.33418, lat: 33.64532 },
  { id: "flight-lwr-canyon-trail-end", layer: "flight", title: "LWR Canyon Trail: End", location: "La Quinta, CA", lon: -116.33602, lat: 33.64439 },
  { id: "flight-pga-west-upper-rock-formation", layer: "flight", title: "PGA West: Upper Rock Formation", location: "La Quinta, CA", lon: -116.31998, lat: 33.67968, note: "Overlook of the Pete Dye Mountain Course." },
  { id: "point-selfie-rock-original", layer: "point", title: "Selfie Rock (Original)", location: "La Quinta, CA", lon: -116.32623, lat: 33.64963 },
  { id: "point-the-nose", layer: "point", title: "The Nose", location: "La Quinta, CA", lon: -116.3177, lat: 33.64717 },
  { id: "point-oasis-mountain", layer: "point", title: "Oasis Mountain", location: "La Quinta, CA", lon: -116.31764, lat: 33.64511 },
  { id: "point-rock-garden", layer: "point", title: "Rock Garden", location: "La Quinta, CA", lon: -116.30848, lat: 33.64614 },
  { id: "point-cove-quarry-overlook", layer: "point", title: "Cove Quarry Overlook", location: "La Quinta, CA", lon: -116.2983, lat: 33.63758 },
  { id: "point-golf-course-overlook", layer: "point", title: "Golf Course Overlook", location: "La Quinta, CA", lon: -116.31906, lat: 33.67949 },
  { id: "point-drone-playground", layer: "point", title: "Drone Playground", location: "La Quinta, CA", lon: -116.32054, lat: 33.66134 },
  { id: "point-selfie-rock-monster-rock", layer: "point", title: "Selfie Rock (Monster Rock)", location: "La Quinta, CA", lon: -116.33536, lat: 33.65436 },
];
