export type SeasonId = 'winter' | 'summer';

export interface SeasonPeriodConfig {
  id: SeasonId;
  label: string;
  /** Inclusive seasonal start boundary in MM-DD format; null until finalized */
  startMonthDay: string | null;
  /** Inclusive seasonal end boundary in MM-DD format; null until finalized */
  endMonthDay: string | null;
  /** Indicates whether operational dates have been finalized */
  datesConfigured: boolean;
  notes: string;
}

export interface SeasonalPickupWindow {
  /** Configurable pickup time window string (null until operational timings are finalized) */
  pickupTime: string | null;
  /** Configurable return time window string (null until operational timings are finalized) */
  returnTime: string | null;
  /** Explicit guard preventing unverified seasonal timings from overriding package data */
  timingsVerified: boolean;
}

export interface CategorySeasonalSchedule {
  categoryId: 'morning' | 'evening' | 'private' | 'buggy';
  categoryLabel: string;
  winter: SeasonalPickupWindow;
  summer: SeasonalPickupWindow;
}

export interface SeasonalScheduleConfig {
  defaultActiveSeason: SeasonId | null;
  seasons: Record<SeasonId, SeasonPeriodConfig>;
  categories: Record<CategorySeasonalSchedule['categoryId'], CategorySeasonalSchedule>;
}

/**
 * Centralized seasonal schedule configuration for Winter and Summer operations.
 * Placeholder null values preserve existing package timings until official seasonal
 * pickup/return hours and date windows are finalized and verified.
 */
export const SEASONAL_SCHEDULE_CONFIG: SeasonalScheduleConfig = {
  defaultActiveSeason: null,
  seasons: {
    winter: {
      id: 'winter',
      label: 'Winter Season',
      startMonthDay: null,
      endMonthDay: null,
      datesConfigured: false,
      notes: 'Configurable Winter season window pending final schedule confirmation.',
    },
    summer: {
      id: 'summer',
      label: 'Summer Season',
      startMonthDay: null,
      endMonthDay: null,
      datesConfigured: false,
      notes: 'Configurable Summer season window pending final schedule confirmation.',
    },
  },
  categories: {
    morning: {
      categoryId: 'morning',
      categoryLabel: 'Morning Safari',
      winter: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
      summer: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
    },
    evening: {
      categoryId: 'evening',
      categoryLabel: 'Evening Safari',
      winter: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
      summer: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
    },
    private: {
      categoryId: 'private',
      categoryLabel: 'Private Safari',
      winter: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
      summer: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
    },
    buggy: {
      categoryId: 'buggy',
      categoryLabel: 'Dune Buggy',
      winter: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
      summer: {
        pickupTime: null,
        returnTime: null,
        timingsVerified: false,
      },
    },
  },
};

export function resolveConfiguredSeason(
  referenceDate: Date = new Date(),
  config: SeasonalScheduleConfig = SEASONAL_SCHEDULE_CONFIG
): SeasonId | null {
  const winter = config.seasons.winter;
  const summer = config.seasons.summer;
  if (!winter.datesConfigured || !summer.datesConfigured || !winter.startMonthDay || !winter.endMonthDay) {
    return config.defaultActiveSeason;
  }

  const mm = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const dd = String(referenceDate.getDate()).padStart(2, '0');
  const currentMmDd = `${mm}-${dd}`;

  const inRange = (start: string, end: string) =>
    start <= end
      ? currentMmDd >= start && currentMmDd <= end
      : currentMmDd >= start || currentMmDd <= end;

  if (inRange(winter.startMonthDay, winter.endMonthDay)) return 'winter';
  if (summer.startMonthDay && summer.endMonthDay && inRange(summer.startMonthDay, summer.endMonthDay)) {
    return 'summer';
  }
  return config.defaultActiveSeason;
}

export function getVerifiedSeasonalTiming(
  categoryId: CategorySeasonalSchedule['categoryId'],
  seasonId: SeasonId | null = resolveConfiguredSeason(),
  config: SeasonalScheduleConfig = SEASONAL_SCHEDULE_CONFIG
): SeasonalPickupWindow | null {
  if (!seasonId) return null;
  const categorySchedule = config.categories[categoryId];
  if (!categorySchedule) return null;
  const windowConfig = categorySchedule[seasonId];
  return windowConfig.timingsVerified ? windowConfig : null;
}
