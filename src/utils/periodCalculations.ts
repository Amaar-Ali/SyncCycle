import { DayInfo, CycleData } from '@/types/period';

export const calculateCyclePhase = (
  date: Date,
  lastPeriodStart: Date,
  cycleLength: number,
  periodLength: number
): DayInfo => {
  try {
    // Validate inputs
    if (!date || !lastPeriodStart || isNaN(date.getTime()) || isNaN(lastPeriodStart.getTime())) {
      console.error("Invalid date inputs:", { date, lastPeriodStart });
      return {
        date: new Date().toISOString().split('T')[0],
        phase: null,
        isPeriod: false,
        isOvulation: false,
        isFertile: false,
        dayOfCycle: 1
      };
    }
    
    // Ensure cycleLength and periodLength are valid
    const validCycleLength = cycleLength && cycleLength > 0 ? cycleLength : 28;
    const validPeriodLength = periodLength && periodLength > 0 ? periodLength : 5;
    
    // Calculate days difference and day of cycle
    const daysDiff = Math.floor((date.getTime() - lastPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
    
    // Handle negative days (date is before last period)
    if (daysDiff < 0) {
      // Find the previous cycle
      const prevCycleDay = validCycleLength + (daysDiff % validCycleLength);
      return calculatePhaseFromDayOfCycle(prevCycleDay, validCycleLength, validPeriodLength, date);
    }
    
    const dayOfCycle = (daysDiff % validCycleLength) + 1;
    return calculatePhaseFromDayOfCycle(dayOfCycle, validCycleLength, validPeriodLength, date);
  } catch (error) {
    console.error("Error in calculateCyclePhase:", error);
    return {
      date: new Date().toISOString().split('T')[0],
      phase: null,
      isPeriod: false,
      isOvulation: false,
      isFertile: false,
      dayOfCycle: 1
    };
  }
};

// Helper function to calculate phase from day of cycle
const calculatePhaseFromDayOfCycle = (
  dayOfCycle: number,
  cycleLength: number,
  periodLength: number,
  date: Date
): DayInfo => {
  let phase: DayInfo['phase'] = 'follicular'; // Default to follicular phase
  let isPeriod = false;
  let isOvulation = false;
  let isFertile = false;

  // Ensure valid inputs with fallbacks
  const validDayOfCycle = isNaN(dayOfCycle) || dayOfCycle <= 0 ? 1 : dayOfCycle;
  const validCycleLength = isNaN(cycleLength) || cycleLength <= 0 ? 28 : cycleLength;
  const validPeriodLength = isNaN(periodLength) || periodLength <= 0 ? 5 : periodLength;
  
  const ovulationDay = Math.max(validCycleLength - 14, validPeriodLength + 1);

  if (validDayOfCycle <= validPeriodLength) {
    phase = 'period';
    isPeriod = true;
  } else if (validDayOfCycle <= ovulationDay - 3) {
    phase = 'follicular';
  } else if (validDayOfCycle >= ovulationDay - 2 && validDayOfCycle <= ovulationDay + 2) {
    phase = 'ovulation';
    isOvulation = validDayOfCycle === ovulationDay;
    isFertile = true;
  } else if (validDayOfCycle <= validCycleLength - 5) {
    phase = 'luteal';
  } else {
    phase = 'pms';
  }

  // Fertile window (5 days before and 1 day after ovulation)
  if (validDayOfCycle >= ovulationDay - 5 && validDayOfCycle <= ovulationDay + 1) {
    isFertile = true;
  }

  return {
    date: date.toISOString().split('T')[0],
    phase,
    isPeriod,
    isOvulation,
    isFertile,
    dayOfCycle: validDayOfCycle
  };
};

export const getPredictedPeriods = (cycleData: CycleData, monthsAhead = 3): Date[] => {
  const periods: Date[] = [];
  
  try {
    if (!cycleData.lastPeriodStart) {
      // Use current date as starting point for predictions
      const today = new Date();
      const cycleLength = cycleData.cycleLength || 28;
      
      for (let i = 1; i <= monthsAhead; i++) {
        const predictedPeriod = new Date(today);
        predictedPeriod.setDate(today.getDate() + (cycleLength * i));
        periods.push(predictedPeriod);
      }
      return periods;
    }
    
    const lastPeriod = new Date(cycleData.lastPeriodStart);
    
    // Check if the date is valid
    if (isNaN(lastPeriod.getTime())) {
      // Use current date as fallback
      const today = new Date();
      const cycleLength = cycleData.cycleLength || 28;
      
      for (let i = 1; i <= monthsAhead; i++) {
        const predictedPeriod = new Date(today);
        predictedPeriod.setDate(today.getDate() + (cycleLength * i));
        periods.push(predictedPeriod);
      }
      return periods;
    }
    
    const cycleLength = cycleData.cycleLength || 28;
    const avgCycleLength = cycleData.averageCycleLength || cycleLength;
    
    // Use the actual cycle length for the first prediction
    let nextPeriod = new Date(lastPeriod);
    nextPeriod.setDate(lastPeriod.getDate() + cycleLength);
    periods.push(nextPeriod);
    
    // Use average cycle length for subsequent predictions
    for (let i = 2; i <= monthsAhead; i++) {
      const predictedPeriod = new Date(lastPeriod);
      predictedPeriod.setDate(lastPeriod.getDate() + (avgCycleLength * i));
      periods.push(predictedPeriod);
    }
    
    return periods;
  } catch (error) {
    console.error("Error in getPredictedPeriods:", error);
    // Return predictions based on current date and default cycle length
    const today = new Date();
    const defaultCycleLength = 28;
    
    for (let i = 1; i <= monthsAhead; i++) {
      const predictedPeriod = new Date(today);
      predictedPeriod.setDate(today.getDate() + (defaultCycleLength * i));
      periods.push(predictedPeriod);
    }
    
    return periods;
  }
};

export const getPhaseColor = (phase: DayInfo['phase']): string => {
  switch (phase) {
    case 'period':
      return 'bg-red-100 border-red-300 text-red-800';
    case 'follicular':
      return 'bg-green-50 border-green-200 text-green-700';
    case 'ovulation':
      return 'bg-blue-100 border-blue-300 text-blue-800';
    case 'luteal':
      return 'bg-yellow-50 border-yellow-200 text-yellow-700';
    case 'pms':
      return 'bg-purple-100 border-purple-300 text-purple-800';
    default:
      return 'bg-gray-50 border-gray-200 text-gray-600';
  }
};

export const calculateAverageCycleLength = (periodEntries: Array<{date: string, isFirstDayOfCycle: boolean}>): number => {
  try {
    // Filter for first day entries and sort by date
    const firstDayEntries = periodEntries
      .filter(entry => entry.isFirstDayOfCycle)
      .map(entry => new Date(entry.date))
      .sort((a, b) => a.getTime() - b.getTime());

    if (firstDayEntries.length < 2) {
      return 28; // Default cycle length if not enough data
    }

    // Calculate cycle lengths between consecutive first days
    const cycleLengths: number[] = [];
    for (let i = 1; i < firstDayEntries.length; i++) {
      const daysDiff = Math.round(
        (firstDayEntries[i].getTime() - firstDayEntries[i - 1].getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // Only include reasonable cycle lengths (21-40 days)
      if (daysDiff >= 21 && daysDiff <= 40) {
        cycleLengths.push(daysDiff);
      }
    }

    if (cycleLengths.length === 0) {
      return 28; // Default if no valid cycles found
    }

    // Calculate average, excluding outliers
    const average = cycleLengths.reduce((sum, length) => sum + length, 0) / cycleLengths.length;
    
    // Round to nearest whole number and ensure it's within reasonable bounds
    return Math.round(Math.min(Math.max(average, 21), 40));
  } catch (error) {
    console.error("Error calculating average cycle length:", error);
    return 28; // Safe default
  }
};

export const updateCycleDataWithEntry = (
  currentCycleData: any,
  periodEntries: Array<{date: string, isFirstDayOfCycle: boolean}>,
  newEntry: {date: string, isFirstDayOfCycle: boolean}
) => {
  try {
    if (!newEntry.isFirstDayOfCycle) {
      return currentCycleData; // No changes if not first day
    }

    // Include the new entry in calculations
    const allEntries = [...periodEntries, newEntry];
    const averageCycleLength = calculateAverageCycleLength(allEntries);

    // Calculate cycle length from last period start to this new first day
    let calculatedCycleLength = currentCycleData.cycleLength;
    if (currentCycleData.lastPeriodStart) {
      const lastPeriodDate = new Date(currentCycleData.lastPeriodStart);
      const newPeriodDate = new Date(newEntry.date);
      const daysDiff = Math.round(
        (newPeriodDate.getTime() - lastPeriodDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // Use calculated cycle length if it's reasonable
      if (daysDiff >= 21 && daysDiff <= 40) {
        calculatedCycleLength = daysDiff;
      }
    }

    return {
      ...currentCycleData,
      lastPeriodStart: newEntry.date,
      cycleLength: calculatedCycleLength,
      averageCycleLength: averageCycleLength
    };
  } catch (error) {
    console.error("Error updating cycle data:", error);
    return {
      ...currentCycleData,
      lastPeriodStart: newEntry.date
    };
  }
};
