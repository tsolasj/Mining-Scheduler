import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area, ComposedChart, Scatter, ReferenceLine } from 'recharts';
import { Calendar, ChevronDown, ChevronRight, Plus, Trash2, Edit3, AlertTriangle, CheckCircle, Clock, Layers, TrendingUp, Database, Settings, Menu, X, Link, Unlink, Play, Pause, Filter, Download, Upload, Search, ChevronLeft, Activity, Target, Zap, Box, Truck, Shuffle, BarChart2, RefreshCw, RotateCcw, Save } from 'lucide-react';
import * as XLSX from 'xlsx';

// ============================================================================
// LOCAL STORAGE PERSISTENCE
// ============================================================================
// This section handles saving and loading your project data automatically.
// Data is stored in your browser and will persist even after closing the tab.
// ============================================================================

const STORAGE_KEY = 'mining-scheduler-data';
const STORAGE_VERSION = 1; // Increment this if data structure changes

// Load data from localStorage
const loadFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    
    // Version check - if structure changed, don't load old data
    if (data.version !== STORAGE_VERSION) {
      console.log('Storage version mismatch, using defaults');
      return null;
    }
    
    console.log('Loaded project data from browser storage');
    return data;
  } catch (error) {
    console.error('Error loading from storage:', error);
    return null;
  }
};

// Save data to localStorage
const saveToStorage = (data) => {
  try {
    const toStore = {
      version: STORAGE_VERSION,
      savedAt: new Date().toISOString(),
      ...data
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    return true;
  } catch (error) {
    console.error('Error saving to storage:', error);
    return false;
  }
};

// Clear all stored data
const clearStorage = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing storage:', error);
    return false;
  }
};

// Export project as JSON file (for backup/sharing)
const exportProjectToJSON = (data) => {
  const exportData = {
    version: STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    ...data
  };
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mining-project-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// ============================================================================

// Sample initial data for underground mining activities
const initialActivities = [
  { id: 1, name: 'Level 1450 - Access Drive', type: 'development', zone: 'North', level: 1450, startDate: '2024-01-15', duration: 45, tonnes: 12500, grade: 0, waste: true, progress: 100, dependencies: [], crew: 'Dev Team A', equipment: 'Jumbo 1', breaks: [], footage: 245, actualTonnes: 12500, actualFootage: 245, comment: 'Completed ahead of schedule' },
  { id: 2, name: 'Level 1450 - Ventilation Raise', type: 'development', zone: 'North', level: 1450, startDate: '2024-02-01', duration: 30, tonnes: 4200, grade: 0, waste: true, progress: 100, dependencies: [1], crew: 'Dev Team B', equipment: 'Raise Borer', breaks: [], footage: 85, actualTonnes: 4200, actualFootage: 85, comment: '' },
  { id: 3, name: 'Stope 1450-N1 - Drilling', type: 'production', zone: 'North', level: 1450, startDate: '2024-03-01', duration: 14, tonnes: 0, grade: 0, waste: false, progress: 100, dependencies: [1, 2], crew: 'Drill Team 1', equipment: 'ITH Drill', breaks: [], footage: 0, actualTonnes: 0, actualFootage: 0, comment: '' },
  { id: 4, name: 'Stope 1450-N1 - Blasting', type: 'production', zone: 'North', level: 1450, startDate: '2024-03-15', duration: 2, tonnes: 0, grade: 0, waste: false, progress: 100, dependencies: [3], crew: 'Blast Crew', equipment: 'Explosives', breaks: [], footage: 0, actualTonnes: 0, actualFootage: 0, comment: '' },
  { id: 5, name: 'Stope 1450-N1 - Mucking', type: 'production', zone: 'North', level: 1450, startDate: '2024-03-17', duration: 21, tonnes: 28500, grade: 8.2, waste: false, progress: 85, dependencies: [4], crew: 'Muck Team 1', equipment: 'LHD 1', breaks: [], footage: 0, actualTonnes: 24200, actualFootage: 0, comment: 'On track for completion' },
  { id: 6, name: 'Level 1400 - Access Decline', type: 'development', zone: 'South', level: 1400, startDate: '2024-02-15', duration: 60, tonnes: 18200, grade: 0, waste: true, progress: 70, dependencies: [], crew: 'Dev Team C', equipment: 'Jumbo 2', breaks: [{ id: 1, startDay: 20, duration: 5, reason: 'Equipment Maintenance' }], footage: 320, actualTonnes: 12740, actualFootage: 224, comment: 'Maintenance break scheduled' },
  { id: 7, name: 'Level 1400 - Ore Drive', type: 'development', zone: 'South', level: 1400, startDate: '2024-04-15', duration: 35, tonnes: 9800, grade: 2.1, waste: false, progress: 40, dependencies: [6], crew: 'Dev Team A', equipment: 'Jumbo 1', breaks: [], footage: 180, actualTonnes: 3920, actualFootage: 72, comment: '' },
  { id: 8, name: 'Stope 1400-S1 - Preparation', type: 'production', zone: 'South', level: 1400, startDate: '2024-05-20', duration: 10, tonnes: 0, grade: 0, waste: false, progress: 0, dependencies: [7], crew: 'Prep Team', equipment: 'Service Truck', breaks: [], footage: 0, actualTonnes: 0, actualFootage: 0, comment: 'Awaiting ore drive completion' },
  { id: 9, name: 'Stope 1400-S1 - Drilling', type: 'production', zone: 'South', level: 1400, startDate: '2024-05-30', duration: 18, tonnes: 0, grade: 0, waste: false, progress: 0, dependencies: [8], crew: 'Drill Team 2', equipment: 'ITH Drill', breaks: [], footage: 0, actualTonnes: 0, actualFootage: 0, comment: '' },
  { id: 10, name: 'Stope 1400-S1 - Blasting', type: 'production', zone: 'South', level: 1400, startDate: '2024-06-17', duration: 2, tonnes: 0, grade: 0, waste: false, progress: 0, dependencies: [9], crew: 'Blast Crew', equipment: 'Explosives', breaks: [], footage: 0, actualTonnes: 0, actualFootage: 0, comment: '' },
  { id: 11, name: 'Stope 1400-S1 - Mucking', type: 'production', zone: 'South', level: 1400, startDate: '2024-06-19', duration: 25, tonnes: 35200, grade: 9.5, waste: false, progress: 0, dependencies: [10], crew: 'Muck Team 2', equipment: 'LHD 2', breaks: [], footage: 0, actualTonnes: 0, actualFootage: 0, comment: '' },
  { id: 12, name: 'Level 1350 - Exploration Drive', type: 'development', zone: 'East', level: 1350, startDate: '2024-03-01', duration: 40, tonnes: 11000, grade: 0, waste: true, progress: 55, dependencies: [], crew: 'Dev Team B', equipment: 'Jumbo 3', breaks: [], footage: 200, actualTonnes: 6050, actualFootage: 110, comment: 'Good ground conditions' },
];

// Utility functions
const parseDate = (dateStr) => new Date(dateStr);
const formatDate = (date) => date.toISOString().split('T')[0];
const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
const daysBetween = (date1, date2) => Math.ceil((date2 - date1) / (1000 * 60 * 60 * 24));

// Calculate total calendar duration including breaks
const getCalendarDuration = (activity) => {
  const breaks = activity.breaks || [];
  const totalBreakDays = breaks.reduce((sum, b) => sum + b.duration, 0);
  return activity.duration + totalBreakDays;
};

// Critical Path Calculation
const calculateCriticalPath = (activities) => {
  const activityMap = new Map(activities.map(a => [a.id, { ...a, es: 0, ef: 0, ls: Infinity, lf: Infinity, slack: 0 }]));
  
  // Forward pass
  const sorted = [...activities].sort((a, b) => parseDate(a.startDate) - parseDate(b.startDate));
  sorted.forEach(activity => {
    const act = activityMap.get(activity.id);
    if (activity.dependencies.length === 0) {
      act.es = 0;
    } else {
      act.es = Math.max(...activity.dependencies.map(depId => {
        const dep = activityMap.get(depId);
        return dep ? dep.ef : 0;
      }));
    }
    act.ef = act.es + activity.duration;
  });
  
  // Find project end
  const projectEnd = Math.max(...[...activityMap.values()].map(a => a.ef));
  
  // Backward pass
  [...sorted].reverse().forEach(activity => {
    const act = activityMap.get(activity.id);
    const successors = activities.filter(a => a.dependencies.includes(activity.id));
    if (successors.length === 0) {
      act.lf = projectEnd;
    } else {
      act.lf = Math.min(...successors.map(s => activityMap.get(s.id).ls));
    }
    act.ls = act.lf - activity.duration;
    act.slack = act.ls - act.es;
  });
  
  return activityMap;
};

// Monte Carlo Distribution Samplers
const sampleNormal = (mean, stdDev) => {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + stdDev * z;
};

const sampleTriangular = (min, mode, max) => {
  const u = Math.random();
  const fc = (mode - min) / (max - min);
  if (u < fc) {
    return min + Math.sqrt(u * (max - min) * (mode - min));
  } else {
    return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
  }
};

const sampleUniform = (min, max) => {
  return min + Math.random() * (max - min);
};

const sampleLognormal = (mean, stdDev) => {
  const normalMean = Math.log(mean * mean / Math.sqrt(stdDev * stdDev + mean * mean));
  const normalStdDev = Math.sqrt(Math.log(1 + (stdDev * stdDev) / (mean * mean)));
  return Math.exp(sampleNormal(normalMean, normalStdDev));
};

const sampleDistribution = (param) => {
  switch (param.distribution) {
    case 'normal':
      return Math.max(param.min || 0, sampleNormal(param.mean, param.stdDev));
    case 'triangular':
      return sampleTriangular(param.min, param.mode, param.max);
    case 'uniform':
      return sampleUniform(param.min, param.max);
    case 'lognormal':
      return sampleLognormal(param.mean, param.stdDev);
    case 'fixed':
    default:
      return param.value;
  }
};

// NSR Calculation Function
const calculateNSR = (params) => {
  const {
    tonnes,
    grade,
    recovery,
    metalPrice,
    miningCost,
    processingCost,
    tcRc, // Treatment & Refining Charges
    transportCost,
    royalty,
    discountRate,
    projectYears
  } = params;

  // Contained metal (oz or tonnes depending on metal)
  const containedMetal = tonnes * (grade / 1000000) * (recovery / 100); // grade in g/t, convert to tonnes
  
  // Gross revenue
  const grossRevenue = containedMetal * metalPrice;
  
  // Costs
  const totalMiningCost = tonnes * miningCost;
  const totalProcessingCost = tonnes * processingCost;
  const totalTcRc = containedMetal * tcRc;
  const totalTransport = containedMetal * transportCost;
  const totalRoyalty = grossRevenue * (royalty / 100);
  
  // Net Smelter Return
  const nsr = grossRevenue - totalTcRc - totalTransport - totalRoyalty;
  
  // Operating margin
  const operatingCost = totalMiningCost + totalProcessingCost;
  const operatingMargin = nsr - operatingCost;
  
  // Simple NPV calculation (annual cash flows)
  const annualCashFlow = operatingMargin / projectYears;
  let npv = 0;
  for (let year = 1; year <= projectYears; year++) {
    npv += annualCashFlow / Math.pow(1 + discountRate / 100, year);
  }
  
  return {
    grossRevenue,
    nsr,
    operatingCost,
    operatingMargin,
    npv,
    nsrPerTonne: nsr / tonnes,
    containedMetal,
    totalTcRc,
    totalRoyalty
  };
};

// Run Monte Carlo Simulation
const runMonteCarloSimulation = (mcParams, iterations) => {
  const results = [];
  
  for (let i = 0; i < iterations; i++) {
    const sampledParams = {
      tonnes: sampleDistribution(mcParams.tonnes),
      grade: sampleDistribution(mcParams.grade),
      recovery: sampleDistribution(mcParams.recovery),
      metalPrice: sampleDistribution(mcParams.metalPrice),
      miningCost: sampleDistribution(mcParams.miningCost),
      processingCost: sampleDistribution(mcParams.processingCost),
      tcRc: sampleDistribution(mcParams.tcRc),
      transportCost: sampleDistribution(mcParams.transportCost),
      royalty: sampleDistribution(mcParams.royalty),
      discountRate: mcParams.discountRate.value,
      projectYears: mcParams.projectYears.value
    };
    
    const result = calculateNSR(sampledParams);
    results.push({
      iteration: i + 1,
      ...sampledParams,
      ...result
    });
  }
  
  return results;
};

// Calculate percentile
const percentile = (arr, p) => {
  if (!arr || arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0];
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  if (lower < 0) return sorted[0];
  if (upper >= sorted.length) return sorted[sorted.length - 1];
  return sorted[lower] + (index - lower) * (sorted[upper] - sorted[lower]);
};

// Calculate statistics
const calculateStats = (values) => {
  if (!values || values.length === 0) {
    return { mean: 0, stdDev: 0, min: 0, max: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, coeffOfVar: 0 };
  }
  
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);
  const sorted = [...values].sort((a, b) => a - b);
  
  return {
    mean,
    stdDev,
    min: sorted[0],
    max: sorted[n - 1],
    p10: percentile(values, 10),
    p25: percentile(values, 25),
    p50: percentile(values, 50),
    p75: percentile(values, 75),
    p90: percentile(values, 90),
    coeffOfVar: mean !== 0 ? (stdDev / mean) * 100 : 0
  };
};

// Create histogram data
const createHistogram = (values, bins = 30) => {
  if (!values || values.length === 0) {
    return Array(bins).fill(0).map((_, i) => ({
      binStart: 0,
      binEnd: 0,
      binMid: 0,
      count: 0,
      frequency: 0
    }));
  }
  
  const min = Math.min(...values);
  const max = Math.max(...values);
  
  // Handle edge case where all values are the same
  if (min === max) {
    return [{
      binStart: min - 1,
      binEnd: max + 1,
      binMid: min,
      count: values.length,
      frequency: 100
    }];
  }
  
  const binWidth = (max - min) / bins;
  const histogram = Array(bins).fill(null).map((_, i) => ({
    binStart: min + i * binWidth,
    binEnd: min + (i + 1) * binWidth,
    binMid: min + (i + 0.5) * binWidth,
    count: 0,
    frequency: 0
  }));
  
  values.forEach(val => {
    const binIndex = Math.min(Math.floor((val - min) / binWidth), bins - 1);
    if (histogram[binIndex]) {
      histogram[binIndex].count++;
    }
  });
  
  histogram.forEach(bin => {
    if (bin) {
      bin.frequency = (bin.count / values.length) * 100;
    }
  });
  
  return histogram;
};

// Default Monte Carlo Parameters
const defaultMCParams = {
  tonnes: { distribution: 'triangular', min: 80000, mode: 100000, max: 130000, label: 'Total Tonnes', unit: 't' },
  grade: { distribution: 'normal', mean: 8.5, stdDev: 1.5, min: 4, label: 'Grade', unit: 'g/t' },
  recovery: { distribution: 'triangular', min: 88, mode: 92, max: 96, label: 'Recovery', unit: '%' },
  metalPrice: { distribution: 'lognormal', mean: 1900, stdDev: 200, label: 'Metal Price', unit: '$/oz' },
  miningCost: { distribution: 'triangular', min: 45, mode: 55, max: 70, label: 'Mining Cost', unit: '$/t' },
  processingCost: { distribution: 'triangular', min: 18, mode: 22, max: 28, label: 'Processing Cost', unit: '$/t' },
  tcRc: { distribution: 'uniform', min: 80, max: 120, label: 'TC/RC', unit: '$/oz' },
  transportCost: { distribution: 'fixed', value: 15, label: 'Transport Cost', unit: '$/oz' },
  royalty: { distribution: 'fixed', value: 3, label: 'Royalty', unit: '%' },
  discountRate: { distribution: 'fixed', value: 8, label: 'Discount Rate', unit: '%' },
  projectYears: { distribution: 'fixed', value: 5, label: 'Project Years', unit: 'yrs' }
};

// Main App Component
export default function MiningScheduler() {
  // Load saved data from localStorage (if any)
  const savedData = useMemo(() => loadFromStorage(), []);
  
  // State that should be persisted
  const [activities, setActivities] = useState(savedData?.activities || initialActivities);
  const [baselines, setBaselines] = useState(savedData?.baselines || []);
  const [activeBaseline, setActiveBaseline] = useState(savedData?.activeBaseline || null);
  const [resources, setResources] = useState(savedData?.resources || [
    { id: 1, name: 'Jumbo Drill', type: 'equipment', capacity: 2, unit: 'units', color: '#3b82f6' },
    { id: 2, name: 'Bogger/LHD', type: 'equipment', capacity: 3, unit: 'units', color: '#f59e0b' },
    { id: 3, name: 'Haul Truck', type: 'equipment', capacity: 4, unit: 'units', color: '#10b981' },
    { id: 4, name: 'Development Crew', type: 'crew', capacity: 4, unit: 'crews', color: '#8b5cf6' },
    { id: 5, name: 'Production Crew', type: 'crew', capacity: 3, unit: 'crews', color: '#ec4899' },
    { id: 6, name: 'Support Crew', type: 'crew', capacity: 2, unit: 'crews', color: '#06b6d4' },
  ]);
  const [resourceAssignments, setResourceAssignments] = useState(savedData?.resourceAssignments || {
    1: [{ resourceId: 1, quantity: 1 }, { resourceId: 4, quantity: 1 }],
    2: [{ resourceId: 1, quantity: 1 }, { resourceId: 4, quantity: 1 }],
    3: [{ resourceId: 2, quantity: 1 }, { resourceId: 5, quantity: 1 }],
    4: [{ resourceId: 1, quantity: 1 }, { resourceId: 4, quantity: 1 }],
    5: [{ resourceId: 2, quantity: 2 }, { resourceId: 5, quantity: 1 }],
    6: [{ resourceId: 1, quantity: 1 }, { resourceId: 4, quantity: 1 }],
    7: [{ resourceId: 2, quantity: 1 }, { resourceId: 5, quantity: 1 }],
    8: [{ resourceId: 3, quantity: 2 }, { resourceId: 6, quantity: 1 }],
  });
  const [wbsElements, setWbsElements] = useState(savedData?.wbsElements || [
    { id: 'wbs-1', code: '1.0', name: 'North Zone', parentId: null, color: '#f59e0b', expanded: true },
    { id: 'wbs-1-1', code: '1.1', name: 'North Development', parentId: 'wbs-1', color: '#3b82f6', expanded: true },
    { id: 'wbs-1-2', code: '1.2', name: 'North Production', parentId: 'wbs-1', color: '#10b981', expanded: true },
    { id: 'wbs-2', code: '2.0', name: 'South Zone', parentId: null, color: '#8b5cf6', expanded: true },
    { id: 'wbs-2-1', code: '2.1', name: 'South Development', parentId: 'wbs-2', color: '#3b82f6', expanded: true },
    { id: 'wbs-2-2', code: '2.2', name: 'South Production', parentId: 'wbs-2', color: '#10b981', expanded: true },
    { id: 'wbs-3', code: '3.0', name: 'East Zone', parentId: null, color: '#ec4899', expanded: true },
    { id: 'wbs-4', code: '4.0', name: 'West Zone', parentId: null, color: '#06b6d4', expanded: true },
  ]);
  const [activityWbsAssignments, setActivityWbsAssignments] = useState(savedData?.activityWbsAssignments || {
    1: 'wbs-1-1', 2: 'wbs-1-1', 3: 'wbs-1-2', 4: 'wbs-2-1',
    5: 'wbs-2-2', 6: 'wbs-3', 7: 'wbs-3', 8: 'wbs-4',
  });
  const [exclusionConstraints, setExclusionConstraints] = useState(savedData?.exclusionConstraints || [
    { id: 'exc-1', activityA: 4, activityB: 5, reason: 'Ventilation - same exhaust raise', minGapDays: 2 },
  ]);
  const [resourceCalendars, setResourceCalendars] = useState(savedData?.resourceCalendars || {
    1: { workingDays: [1, 2, 3, 4, 5, 6, 7], shiftsPerDay: 2, hoursPerShift: 12, nonWorkingPeriods: [] },
    2: { workingDays: [1, 2, 3, 4, 5, 6, 7], shiftsPerDay: 2, hoursPerShift: 12, nonWorkingPeriods: [] },
    3: { workingDays: [1, 2, 3, 4, 5, 6, 7], shiftsPerDay: 2, hoursPerShift: 12, nonWorkingPeriods: [] },
    4: { workingDays: [1, 2, 3, 4, 5], shiftsPerDay: 2, hoursPerShift: 12, nonWorkingPeriods: [] },
    5: { workingDays: [1, 2, 3, 4, 5, 6, 7], shiftsPerDay: 2, hoursPerShift: 12, nonWorkingPeriods: [] },
    6: { workingDays: [1, 2, 3, 4, 5], shiftsPerDay: 1, hoursPerShift: 12, nonWorkingPeriods: [] },
  });
  
  // Last saved timestamp
  const [lastSaved, setLastSaved] = useState(savedData?.savedAt || null);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved', 'saving', 'unsaved'
  
  // Auto-save effect - saves whenever critical data changes
  useEffect(() => {
    const timer = setTimeout(() => {
      setSaveStatus('saving');
      const success = saveToStorage({
        activities,
        baselines,
        activeBaseline,
        resources,
        resourceAssignments,
        wbsElements,
        activityWbsAssignments,
        exclusionConstraints,
        resourceCalendars,
      });
      if (success) {
        setLastSaved(new Date().toISOString());
        setSaveStatus('saved');
      } else {
        setSaveStatus('unsaved');
      }
    }, 1000); // Debounce saves by 1 second
    
    setSaveStatus('unsaved');
    return () => clearTimeout(timer);
  }, [activities, baselines, activeBaseline, resources, resourceAssignments, wbsElements, activityWbsAssignments, exclusionConstraints, resourceCalendars]);
  
  // Reset to default data
  const resetToDefaults = () => {
    if (window.confirm('This will delete all your data and reset to the default sample project. Are you sure?')) {
      clearStorage();
      window.location.reload();
    }
  };
  
  // Export project as JSON
  const handleExportProject = () => {
    exportProjectToJSON({
      activities,
      baselines,
      activeBaseline,
      resources,
      resourceAssignments,
      wbsElements,
      activityWbsAssignments,
      exclusionConstraints,
      resourceCalendars,
    });
  };
  
  // Import project from JSON
  const handleImportProject = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        if (!data.activities) {
          alert('Invalid project file - no activities found');
          return;
        }
        
        if (window.confirm('This will replace all current data with the imported project. Continue?')) {
          setActivities(data.activities || initialActivities);
          setBaselines(data.baselines || []);
          setActiveBaseline(data.activeBaseline || null);
          setResources(data.resources || resources);
          setResourceAssignments(data.resourceAssignments || {});
          setWbsElements(data.wbsElements || wbsElements);
          setActivityWbsAssignments(data.activityWbsAssignments || {});
          setExclusionConstraints(data.exclusionConstraints || []);
          setResourceCalendars(data.resourceCalendars || resourceCalendars);
        }
      } catch (err) {
        alert('Error reading project file: ' + err.message);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  // UI state (not persisted)
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterZone, setFilterZone] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterName, setFilterName] = useState('');
  const [filterLevel, setFilterLevel] = useState('all');
  const [filterStartDateFrom, setFilterStartDateFrom] = useState('');
  const [filterStartDateTo, setFilterStartDateTo] = useState('');
  const [filterDurationMin, setFilterDurationMin] = useState('');
  const [filterDurationMax, setFilterDurationMax] = useState('');
  const [filterTonnesMin, setFilterTonnesMin] = useState('');
  const [filterTonnesMax, setFilterTonnesMax] = useState('');
  const [filterGradeMin, setFilterGradeMin] = useState('');
  const [filterGradeMax, setFilterGradeMax] = useState('');
  const [filterProgressMin, setFilterProgressMin] = useState('');
  const [filterProgressMax, setFilterProgressMax] = useState('');
  const [filterCrew, setFilterCrew] = useState('all');
  const [filterEquipment, setFilterEquipment] = useState('all');
  const [filterWbs, setFilterWbs] = useState('all');
  const [showFilters, setShowFilters] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [ganttScale, setGanttScale] = useState('month');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Monte Carlo state
  const [mcParams, setMcParams] = useState(defaultMCParams);
  const [mcIterations, setMcIterations] = useState(5000);
  const [mcResults, setMcResults] = useState(null);
  const [mcRunning, setMcRunning] = useState(false);
  const [mcSelectedParam, setMcSelectedParam] = useState('tonnes');
  
  // Inline editing state
  const [editingCell, setEditingCell] = useState(null); // { id: activityId, field: fieldName }
  const [editValue, setEditValue] = useState('');
  
  // Gantt drag and drop state
  const [draggingActivity, setDraggingActivity] = useState(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragOriginalStart, setDragOriginalStart] = useState(null);
  const [linkingFrom, setLinkingFrom] = useState(null); // Activity ID we're linking FROM
  const [isLinkMode, setIsLinkMode] = useState(false);
  const [hoveredActivity, setHoveredActivity] = useState(null);
  const [timelineScale, setTimelineScale] = useState('weeks'); // shifts, days, weeks, months, years
  
  // Break/Split modal state
  const [breakModalOpen, setBreakModalOpen] = useState(false);
  const [breakActivityId, setBreakActivityId] = useState(null);
  const [breakForm, setBreakForm] = useState({ startDay: 1, duration: 1, reason: '' });
  const [showActionsForActivity, setShowActionsForActivity] = useState(null);
  const actionsTimeoutRef = React.useRef(null);

  // Baseline UI state (not persisted - baselines and activeBaseline are loaded above)
  const [overlayBaselines, setOverlayBaselines] = useState([]); // Multiple baselines to show
  const [showBaselineModal, setShowBaselineModal] = useState(false);
  const [baselineName, setBaselineName] = useState('');
  const [showBaselineInGantt, setShowBaselineInGantt] = useState(true);
  const [showGanttInstructions, setShowGanttInstructions] = useState(true);
  const [showResourceInstructions, setShowResourceInstructions] = useState(true);

  // Baseline colors for overlay
  const baselineColors = [
    { stroke: 'rgba(100, 100, 120, 0.7)', fill: 'rgba(100, 100, 120, 0.3)', label: 'Gray' },
    { stroke: 'rgba(59, 130, 246, 0.7)', fill: 'rgba(59, 130, 246, 0.3)', label: 'Blue' },
    { stroke: 'rgba(168, 85, 247, 0.7)', fill: 'rgba(168, 85, 247, 0.3)', label: 'Purple' },
    { stroke: 'rgba(236, 72, 153, 0.7)', fill: 'rgba(236, 72, 153, 0.3)', label: 'Pink' },
  ];

  // Resource UI state (resources are loaded above)
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [resourceForm, setResourceForm] = useState({ name: '', type: 'equipment', capacity: 1, unit: 'units', color: '#3b82f6' });
  const [selectedResourceFilter, setSelectedResourceFilter] = useState('all');
  
  // Calendar UI state (resourceCalendars loaded above)
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [editingCalendarResourceId, setEditingCalendarResourceId] = useState(null);
  const [calendarForm, setCalendarForm] = useState({
    workingDays: [1, 2, 3, 4, 5, 6, 7],
    shiftsPerDay: 2,
    hoursPerShift: 12,
    nonWorkingPeriods: []
  });
  const [newNonWorkingPeriod, setNewNonWorkingPeriod] = useState({ start: '', end: '', reason: '' });
  
  // Resource Leveling state
  const [isLeveling, setIsLeveling] = useState(false);
  const [levelingOptions, setLevelingOptions] = useState({
    method: 'priority', // 'priority', 'startDate', 'criticalPath'
    respectDependencies: true,
    levelingDirection: 'forward', // 'forward' only for now
    maxIterations: 100
  });
  const [showLevelingModal, setShowLevelingModal] = useState(false);
  const [levelingPreview, setLevelingPreview] = useState(null);

  // WBS UI state (wbsElements and activityWbsAssignments loaded above)
  const [showWbsModal, setShowWbsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState(null);
  const [editingWbs, setEditingWbs] = useState(null);
  const [wbsForm, setWbsForm] = useState({ code: '', name: '', parentId: null, color: '#f59e0b' });
  const [ganttGroupBy, setGanttGroupBy] = useState('none'); // 'none', 'wbs', 'zone', 'type'
  const [collapsedWbsGroups, setCollapsedWbsGroups] = useState(new Set());
  
  // Exclusion constraint UI state (exclusionConstraints loaded above)
  const [showExclusionModal, setShowExclusionModal] = useState(false);
  const [exclusionForm, setExclusionForm] = useState({ activityA: '', activityB: '', reason: '', minGapDays: 0 });
  const [editingExclusion, setEditingExclusion] = useState(null);

  // Handle showing/hiding action buttons with delay
  const handleActivityMouseEnter = (activityId) => {
    if (actionsTimeoutRef.current) {
      clearTimeout(actionsTimeoutRef.current);
    }
    setHoveredActivity(activityId);
    setShowActionsForActivity(activityId);
  };

  const handleActivityMouseLeave = () => {
    setHoveredActivity(null);
    // Keep the actions visible for 5 seconds after mouse leaves
    actionsTimeoutRef.current = setTimeout(() => {
      setShowActionsForActivity(null);
    }, 5000);
  };

  // Baseline management functions
  const saveBaseline = () => {
    if (!baselineName.trim()) {
      alert('Please enter a baseline name');
      return;
    }
    
    const newBaseline = {
      id: Date.now(),
      name: baselineName.trim(),
      createdAt: new Date().toISOString(),
      activities: activities.map(a => ({
        id: a.id,
        name: a.name,
        startDate: a.startDate,
        duration: a.duration,
        progress: a.progress,
        tonnes: a.tonnes,
        footage: a.footage || 0,
        type: a.type,
        dependencies: [...a.dependencies],
        breaks: [...(a.breaks || [])],
        crew: a.crew || '',
        equipment: a.equipment || ''
      })),
      resourceAssignments: JSON.parse(JSON.stringify(resourceAssignments))
    };
    
    setBaselines(prev => [...prev, newBaseline]);
    setActiveBaseline(newBaseline.id);
    setShowBaselineModal(false);
    setBaselineName('');
  };

  const deleteBaseline = (baselineId) => {
    if (window.confirm('Are you sure you want to delete this baseline?')) {
      setBaselines(prev => prev.filter(b => b.id !== baselineId));
      if (activeBaseline === baselineId) {
        setActiveBaseline(null);
      }
      setOverlayBaselines(prev => prev.filter(id => id !== baselineId));
    }
  };

  const restoreFromBaseline = (baselineId) => {
    const baseline = baselines.find(b => b.id === baselineId);
    if (!baseline) return;
    
    if (window.confirm(`Restore schedule from "${baseline.name}"?\n\nThis will reset all activities to their baseline dates, durations, progress, and resource assignments. This action cannot be undone.`)) {
      setActivities(prev => {
        return prev.map(activity => {
          const baselineActivity = baseline.activities.find(ba => ba.id === activity.id);
          if (baselineActivity) {
            return {
              ...activity,
              startDate: baselineActivity.startDate,
              duration: baselineActivity.duration,
              progress: baselineActivity.progress,
              tonnes: baselineActivity.tonnes,
              footage: baselineActivity.footage || activity.footage,
              dependencies: [...baselineActivity.dependencies],
              breaks: [...(baselineActivity.breaks || [])],
              crew: baselineActivity.crew || activity.crew,
              equipment: baselineActivity.equipment || activity.equipment
            };
          }
          return activity;
        });
      });
      
      // Restore resource assignments if available
      if (baseline.resourceAssignments) {
        setResourceAssignments(JSON.parse(JSON.stringify(baseline.resourceAssignments)));
      }
    }
  };

  const toggleOverlayBaseline = (baselineId) => {
    setOverlayBaselines(prev => {
      if (prev.includes(baselineId)) {
        return prev.filter(id => id !== baselineId);
      } else if (prev.length < 4) {
        return [...prev, baselineId];
      }
      return prev; // Max 4 overlays
    });
  };

  const getOverlayBaselineActivity = (activityId, baselineId) => {
    const baseline = baselines.find(b => b.id === baselineId);
    if (!baseline) return null;
    return baseline.activities.find(a => a.id === activityId);
  };

  // Resource Management Functions
  const saveResource = () => {
    if (!resourceForm.name.trim()) {
      alert('Please enter a resource name');
      return;
    }
    
    if (editingResource) {
      const oldName = editingResource.name;
      const newName = resourceForm.name.trim();
      const field = editingResource.type === 'crew' ? 'crew' : 'equipment';
      
      // Update the resource
      setResources(prev => prev.map(r => 
        r.id === editingResource.id ? { ...r, ...resourceForm } : r
      ));
      
      // Update any activities that reference this resource by name
      if (oldName !== newName) {
        setActivities(prev => prev.map(a => 
          a[field] === oldName ? { ...a, [field]: newName } : a
        ));
      }
    } else {
      const newResource = {
        id: Date.now(),
        ...resourceForm
      };
      setResources(prev => [...prev, newResource]);
    }
    
    setShowResourceModal(false);
    setEditingResource(null);
    setResourceForm({ name: '', type: 'equipment', capacity: 1, unit: 'units', color: '#3b82f6' });
  };

  const deleteResource = (resourceId) => {
    const resource = resources.find(r => r.id === resourceId);
    if (!resource) return;
    
    if (window.confirm(`Delete "${resource.name}"? This will also remove all assignments.`)) {
      const field = resource.type === 'crew' ? 'crew' : 'equipment';
      
      // Remove the resource
      setResources(prev => prev.filter(r => r.id !== resourceId));
      
      // Remove assignments for this resource
      setResourceAssignments(prev => {
        const updated = {};
        Object.entries(prev).forEach(([actId, assignments]) => {
          updated[actId] = assignments.filter(a => a.resourceId !== resourceId);
        });
        return updated;
      });
      
      // Clear crew/equipment field in activities that referenced this resource
      setActivities(prev => prev.map(a => 
        a[field] === resource.name ? { ...a, [field]: '' } : a
      ));
    }
  };

  const openEditResource = (resource) => {
    setEditingResource(resource);
    setResourceForm({
      name: resource.name,
      type: resource.type,
      capacity: resource.capacity,
      unit: resource.unit,
      color: resource.color
    });
    setShowResourceModal(true);
  };

  const updateResourceAssignment = (activityId, resourceId, quantity) => {
    const resource = resources.find(r => r.id === resourceId);
    
    setResourceAssignments(prev => {
      const current = prev[activityId] || [];
      const existing = current.find(a => a.resourceId === resourceId);
      
      if (quantity <= 0) {
        // Remove assignment
        return {
          ...prev,
          [activityId]: current.filter(a => a.resourceId !== resourceId)
        };
      } else if (existing) {
        // Update quantity
        return {
          ...prev,
          [activityId]: current.map(a => 
            a.resourceId === resourceId ? { ...a, quantity } : a
          )
        };
      } else {
        // Add new assignment
        return {
          ...prev,
          [activityId]: [...current, { resourceId, quantity }]
        };
      }
    });
    
    // Sync to activity's crew/equipment field
    if (resource) {
      const field = resource.type === 'crew' ? 'crew' : 'equipment';
      if (quantity > 0) {
        // Set the activity's crew/equipment to this resource
        setActivities(prev => prev.map(a => 
          a.id === activityId ? { ...a, [field]: resource.name } : a
        ));
      } else {
        // Clear the activity's crew/equipment if this was the assigned resource
        setActivities(prev => prev.map(a => {
          if (a.id === activityId && a[field] === resource.name) {
            return { ...a, [field]: '' };
          }
          return a;
        }));
      }
    }
  };

  // Calculate resource utilization over time
  const resourceUtilization = useMemo(() => {
    const projectStart = parseDate('2024-01-01');
    const projectEnd = parseDate('2024-12-31');
    const weeklyData = [];
    
    let currentDate = new Date(projectStart);
    
    while (currentDate <= projectEnd) {
      const weekStart = new Date(currentDate);
      const weekEnd = addDays(weekStart, 7);
      
      const weekData = {
        week: formatDate(weekStart),
        weekLabel: weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      };
      
      // Calculate utilization for each resource
      resources.forEach(resource => {
        let demand = 0;
        
        activities.forEach(activity => {
          const actStart = parseDate(activity.startDate);
          const actEnd = addDays(actStart, getCalendarDuration(activity));
          
          // Check if activity overlaps with this week
          if (actStart < weekEnd && actEnd > weekStart) {
            const assignments = resourceAssignments[activity.id] || [];
            const assignment = assignments.find(a => a.resourceId === resource.id);
            if (assignment) {
              demand += assignment.quantity;
            }
          }
        });
        
        weekData[`resource_${resource.id}`] = demand;
        weekData[`capacity_${resource.id}`] = resource.capacity;
        weekData[`overalloc_${resource.id}`] = demand > resource.capacity;
      });
      
      weeklyData.push(weekData);
      currentDate = addDays(currentDate, 7);
    }
    
    return weeklyData;
  }, [activities, resources, resourceAssignments]);

  // Detect resource conflicts
  const resourceConflicts = useMemo(() => {
    const conflicts = [];
    
    resourceUtilization.forEach(week => {
      resources.forEach(resource => {
        const demand = week[`resource_${resource.id}`];
        const capacity = week[`capacity_${resource.id}`];
        
        if (demand > capacity) {
          // Find which activities are causing the conflict
          const weekStart = parseDate(week.week);
          const weekEnd = addDays(weekStart, 7);
          
          const conflictingActivities = activities.filter(activity => {
            const actStart = parseDate(activity.startDate);
            const actEnd = addDays(actStart, getCalendarDuration(activity));
            
            if (actStart < weekEnd && actEnd > weekStart) {
              const assignments = resourceAssignments[activity.id] || [];
              return assignments.some(a => a.resourceId === resource.id);
            }
            return false;
          });
          
          conflicts.push({
            week: week.week,
            weekLabel: week.weekLabel,
            resource: resource,
            demand,
            capacity,
            overBy: demand - capacity,
            activities: conflictingActivities
          });
        }
      });
    });
    
    return conflicts;
  }, [resourceUtilization, resources, activities, resourceAssignments]);

  // Get conflicts for a specific activity
  const getActivityConflicts = (activityId) => {
    return resourceConflicts.filter(c => 
      c.activities.some(a => a.id === activityId)
    );
  };

  // Exclusion constraint violations - detect overlapping activities that shouldn't overlap
  const exclusionViolations = useMemo(() => {
    const violations = [];
    
    exclusionConstraints.forEach(constraint => {
      const actA = activities.find(a => a.id === constraint.activityA);
      const actB = activities.find(a => a.id === constraint.activityB);
      
      if (!actA || !actB) return;
      
      const startA = parseDate(actA.startDate);
      const endA = addDays(startA, getCalendarDuration(actA));
      const startB = parseDate(actB.startDate);
      const endB = addDays(startB, getCalendarDuration(actB));
      
      // Check for overlap (with minimum gap consideration)
      const minGap = constraint.minGapDays || 0;
      const adjustedEndA = addDays(endA, minGap);
      const adjustedEndB = addDays(endB, minGap);
      
      // Activities overlap if one starts before the other ends (plus gap)
      const overlaps = (startA < adjustedEndB && startB < adjustedEndA);
      
      if (overlaps) {
        // Calculate actual gap (negative means overlap)
        let actualGap;
        if (endA <= startB) {
          actualGap = daysBetween(endA, startB);
        } else if (endB <= startA) {
          actualGap = daysBetween(endB, startA);
        } else {
          // True overlap
          const overlapStart = new Date(Math.max(startA, startB));
          const overlapEnd = new Date(Math.min(endA, endB));
          actualGap = -daysBetween(overlapStart, overlapEnd);
        }
        
        violations.push({
          constraint,
          activityA: actA,
          activityB: actB,
          actualGap,
          requiredGap: minGap,
          severity: minGap > 0 && actualGap >= 0 ? 'warning' : 'critical'
        });
      }
    });
    
    return violations;
  }, [exclusionConstraints, activities]);
  
  // Check if an activity has exclusion violations
  const getActivityExclusionViolations = (activityId) => {
    return exclusionViolations.filter(v => 
      v.activityA.id === activityId || v.activityB.id === activityId
    );
  };
  
  // Exclusion constraint management functions
  const saveExclusionConstraint = () => {
    if (!exclusionForm.activityA || !exclusionForm.activityB) {
      alert('Please select both activities');
      return;
    }
    
    if (exclusionForm.activityA === exclusionForm.activityB) {
      alert('Please select two different activities');
      return;
    }
    
    // Check for duplicate constraint
    const isDuplicate = exclusionConstraints.some(c => 
      c.id !== editingExclusion?.id &&
      ((c.activityA === parseInt(exclusionForm.activityA) && c.activityB === parseInt(exclusionForm.activityB)) ||
       (c.activityA === parseInt(exclusionForm.activityB) && c.activityB === parseInt(exclusionForm.activityA)))
    );
    
    if (isDuplicate) {
      alert('A constraint between these activities already exists');
      return;
    }
    
    if (editingExclusion) {
      setExclusionConstraints(prev => prev.map(c => 
        c.id === editingExclusion.id ? {
          ...c,
          activityA: parseInt(exclusionForm.activityA),
          activityB: parseInt(exclusionForm.activityB),
          reason: exclusionForm.reason,
          minGapDays: parseInt(exclusionForm.minGapDays) || 0
        } : c
      ));
    } else {
      const newConstraint = {
        id: `exc-${Date.now()}`,
        activityA: parseInt(exclusionForm.activityA),
        activityB: parseInt(exclusionForm.activityB),
        reason: exclusionForm.reason || 'No overlap allowed',
        minGapDays: parseInt(exclusionForm.minGapDays) || 0
      };
      setExclusionConstraints(prev => [...prev, newConstraint]);
    }
    
    setShowExclusionModal(false);
    setEditingExclusion(null);
    setExclusionForm({ activityA: '', activityB: '', reason: '', minGapDays: 0 });
  };
  
  const deleteExclusionConstraint = (constraintId) => {
    if (window.confirm('Delete this exclusion constraint?')) {
      setExclusionConstraints(prev => prev.filter(c => c.id !== constraintId));
    }
  };
  
  const openEditExclusion = (constraint) => {
    setEditingExclusion(constraint);
    setExclusionForm({
      activityA: constraint.activityA.toString(),
      activityB: constraint.activityB.toString(),
      reason: constraint.reason,
      minGapDays: constraint.minGapDays || 0
    });
    setShowExclusionModal(true);
  };

  // Resource Calendar Functions
  const getResourceCalendar = (resourceId) => {
    return resourceCalendars[resourceId] || {
      workingDays: [1, 2, 3, 4, 5, 6, 7],
      shiftsPerDay: 2,
      hoursPerShift: 12,
      nonWorkingPeriods: []
    };
  };

  const isResourceAvailable = (resourceId, date) => {
    const calendar = getResourceCalendar(resourceId);
    const dateObj = typeof date === 'string' ? parseDate(date) : date;
    const dayOfWeek = dateObj.getDay() || 7; // Convert Sunday from 0 to 7
    
    // Check if it's a working day
    if (!calendar.workingDays.includes(dayOfWeek)) {
      return false;
    }
    
    // Check if it's in a non-working period
    const dateStr = formatDate(dateObj);
    for (const period of calendar.nonWorkingPeriods) {
      if (dateStr >= period.start && dateStr <= period.end) {
        return false;
      }
    }
    
    return true;
  };

  const getResourceAvailabilityForWeek = (resourceId, weekStart) => {
    const calendar = getResourceCalendar(resourceId);
    let availableDays = 0;
    
    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      if (isResourceAvailable(resourceId, date)) {
        availableDays++;
      }
    }
    
    return {
      availableDays,
      totalShifts: availableDays * calendar.shiftsPerDay,
      totalHours: availableDays * calendar.shiftsPerDay * calendar.hoursPerShift
    };
  };

  const openCalendarEditor = (resourceId) => {
    const calendar = getResourceCalendar(resourceId);
    setEditingCalendarResourceId(resourceId);
    setCalendarForm({
      workingDays: [...calendar.workingDays],
      shiftsPerDay: calendar.shiftsPerDay,
      hoursPerShift: calendar.hoursPerShift,
      nonWorkingPeriods: calendar.nonWorkingPeriods.map(p => ({ ...p }))
    });
    setNewNonWorkingPeriod({ start: '', end: '', reason: '' });
    setShowCalendarModal(true);
  };

  const saveResourceCalendar = () => {
    if (!editingCalendarResourceId) return;
    
    setResourceCalendars(prev => ({
      ...prev,
      [editingCalendarResourceId]: {
        workingDays: [...calendarForm.workingDays],
        shiftsPerDay: calendarForm.shiftsPerDay,
        hoursPerShift: calendarForm.hoursPerShift,
        nonWorkingPeriods: calendarForm.nonWorkingPeriods.map(p => ({ ...p }))
      }
    }));
    
    setShowCalendarModal(false);
    setEditingCalendarResourceId(null);
  };

  const addNonWorkingPeriod = () => {
    if (!newNonWorkingPeriod.start || !newNonWorkingPeriod.end || !newNonWorkingPeriod.reason) {
      alert('Please fill in all fields for the non-working period');
      return;
    }
    
    setCalendarForm(prev => ({
      ...prev,
      nonWorkingPeriods: [...prev.nonWorkingPeriods, { ...newNonWorkingPeriod }]
    }));
    setNewNonWorkingPeriod({ start: '', end: '', reason: '' });
  };

  const removeNonWorkingPeriod = (index) => {
    setCalendarForm(prev => ({
      ...prev,
      nonWorkingPeriods: prev.nonWorkingPeriods.filter((_, i) => i !== index)
    }));
  };

  const toggleWorkingDay = (day) => {
    setCalendarForm(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter(d => d !== day)
        : [...prev.workingDays, day].sort((a, b) => a - b)
    }));
  };

  // Resource Leveling Algorithm
  const performResourceLeveling = (preview = false) => {
    setIsLeveling(true);
    
    // Create a copy of activities to work with
    let leveledActivities = activities.map(a => ({
      ...a,
      originalStartDate: a.startDate // Store original for comparison
    }));
    
    // Sort activities based on leveling method
    const sortActivities = (acts) => {
      switch (levelingOptions.method) {
        case 'criticalPath':
          // Critical path activities first, then by start date
          return [...acts].sort((a, b) => {
            const aIsCritical = criticalPath.includes(a.id);
            const bIsCritical = criticalPath.includes(b.id);
            if (aIsCritical && !bIsCritical) return -1;
            if (!aIsCritical && bIsCritical) return 1;
            return parseDate(a.startDate) - parseDate(b.startDate);
          });
        case 'startDate':
          return [...acts].sort((a, b) => parseDate(a.startDate) - parseDate(b.startDate));
        case 'priority':
        default:
          // Development before production, then by start date
          return [...acts].sort((a, b) => {
            if (a.type === 'development' && b.type !== 'development') return -1;
            if (a.type !== 'development' && b.type === 'development') return 1;
            return parseDate(a.startDate) - parseDate(b.startDate);
          });
      }
    };
    
    let iterations = 0;
    let hasConflicts = true;
    
    while (hasConflicts && iterations < levelingOptions.maxIterations) {
      iterations++;
      hasConflicts = false;
      
      // Sort activities
      leveledActivities = sortActivities(leveledActivities);
      
      // Check for conflicts week by week
      const projectStart = parseDate('2024-01-01');
      const projectEnd = parseDate('2024-12-31');
      let currentDate = new Date(projectStart);
      
      while (currentDate <= projectEnd) {
        const weekStart = new Date(currentDate);
        const weekEnd = addDays(weekStart, 7);
        
        // Check each resource
        for (const resource of resources) {
          let demand = 0;
          const conflictingActs = [];
          
          // Calculate demand for this week
          for (const activity of leveledActivities) {
            const actStart = parseDate(activity.startDate);
            const actEnd = addDays(actStart, getCalendarDuration(activity));
            
            // Check if activity overlaps with this week
            if (actStart < weekEnd && actEnd > weekStart) {
              const assignments = resourceAssignments[activity.id] || [];
              const assignment = assignments.find(a => a.resourceId === resource.id);
              if (assignment) {
                demand += assignment.quantity;
                conflictingActs.push(activity);
              }
            }
          }
          
          // If over capacity, move the lowest priority conflicting activity
          if (demand > resource.capacity && conflictingActs.length > 1) {
            hasConflicts = true;
            
            // Find the activity to move (last one in sorted order, respecting critical path)
            let activityToMove = null;
            for (let i = conflictingActs.length - 1; i >= 0; i--) {
              const act = conflictingActs[i];
              // Don't move critical path activities if using that method
              if (levelingOptions.method === 'criticalPath' && criticalPath.includes(act.id)) {
                continue;
              }
              activityToMove = act;
              break;
            }
            
            if (activityToMove) {
              // Move activity to start after this week
              const newStartDate = formatDate(weekEnd);
              
              // Check dependencies - can't start before predecessors finish
              if (levelingOptions.respectDependencies) {
                let latestPredEnd = parseDate(newStartDate);
                for (const depId of activityToMove.dependencies) {
                  const pred = leveledActivities.find(a => a.id === depId);
                  if (pred) {
                    const predEnd = addDays(parseDate(pred.startDate), getCalendarDuration(pred));
                    if (predEnd > latestPredEnd) {
                      latestPredEnd = predEnd;
                    }
                  }
                }
                activityToMove.startDate = formatDate(latestPredEnd);
              } else {
                activityToMove.startDate = newStartDate;
              }
              
              // Update successors if respecting dependencies
              if (levelingOptions.respectDependencies) {
                const updateSuccessors = (actId, newEndDate) => {
                  leveledActivities.forEach(act => {
                    if (act.dependencies.includes(actId)) {
                      const actStart = parseDate(act.startDate);
                      if (actStart < newEndDate) {
                        act.startDate = formatDate(newEndDate);
                        const actEnd = addDays(parseDate(act.startDate), getCalendarDuration(act));
                        updateSuccessors(act.id, actEnd);
                      }
                    }
                  });
                };
                
                const movedEnd = addDays(parseDate(activityToMove.startDate), getCalendarDuration(activityToMove));
                updateSuccessors(activityToMove.id, movedEnd);
              }
            }
          }
        }
        
        currentDate = addDays(currentDate, 7);
      }
    }
    
    // Calculate statistics
    const stats = {
      activitiesMoved: leveledActivities.filter(a => a.startDate !== a.originalStartDate).length,
      iterations: iterations,
      maxDelay: 0,
      originalEndDate: null,
      newEndDate: null
    };
    
    // Find original and new project end dates
    let originalEnd = parseDate('2024-01-01');
    let newEnd = parseDate('2024-01-01');
    
    activities.forEach(a => {
      const end = addDays(parseDate(a.startDate), getCalendarDuration(a));
      if (end > originalEnd) originalEnd = end;
    });
    
    leveledActivities.forEach(a => {
      const end = addDays(parseDate(a.startDate), getCalendarDuration(a));
      if (end > newEnd) newEnd = end;
      
      const delay = daysBetween(parseDate(a.originalStartDate), parseDate(a.startDate));
      if (delay > stats.maxDelay) stats.maxDelay = delay;
    });
    
    stats.originalEndDate = formatDate(originalEnd);
    stats.newEndDate = formatDate(newEnd);
    stats.projectDelay = daysBetween(originalEnd, newEnd);
    
    if (preview) {
      setLevelingPreview({
        activities: leveledActivities,
        stats: stats
      });
      setIsLeveling(false);
    } else {
      // Apply the leveling
      setActivities(leveledActivities.map(a => {
        const { originalStartDate, ...rest } = a;
        return rest;
      }));
      setLevelingPreview(null);
      setShowLevelingModal(false);
      setIsLeveling(false);
    }
  };

  const applyLevelingPreview = () => {
    if (!levelingPreview) return;
    
    setActivities(levelingPreview.activities.map(a => {
      const { originalStartDate, ...rest } = a;
      return rest;
    }));
    setLevelingPreview(null);
    setShowLevelingModal(false);
  };

  // WBS Functions
  const getWbsElement = (wbsId) => wbsElements.find(w => w.id === wbsId);
  
  const getWbsChildren = (parentId) => wbsElements.filter(w => w.parentId === parentId);
  
  const getWbsDepth = (wbsId) => {
    let depth = 0;
    let current = getWbsElement(wbsId);
    while (current?.parentId) {
      depth++;
      current = getWbsElement(current.parentId);
    }
    return depth;
  };
  
  const getAllWbsDescendants = (wbsId) => {
    const descendants = [];
    const children = getWbsChildren(wbsId);
    children.forEach(child => {
      descendants.push(child);
      descendants.push(...getAllWbsDescendants(child.id));
    });
    return descendants;
  };
  
  const getActivitiesForWbs = (wbsId, includeDescendants = true) => {
    const wbsIds = includeDescendants 
      ? [wbsId, ...getAllWbsDescendants(wbsId).map(w => w.id)]
      : [wbsId];
    return activities.filter(a => wbsIds.includes(activityWbsAssignments[a.id]));
  };
  
  // Comprehensive WBS roll-up with hierarchical aggregation
  const getWbsRollup = (wbsId) => {
    const directActivities = activities.filter(a => activityWbsAssignments[a.id] === wbsId);
    const allActivities = getActivitiesForWbs(wbsId, true);
    const childWbs = getWbsChildren(wbsId);
    
    if (allActivities.length === 0 && childWbs.length === 0) return null;
    
    // Calculate direct values (only activities assigned directly to this WBS)
    let directPlannedTonnes = 0;
    let directActualTonnes = 0;
    let directPlannedFootage = 0;
    let directActualFootage = 0;
    let directDuration = 0;
    let directWeightedProgress = 0;
    
    directActivities.forEach(a => {
      directPlannedTonnes += a.tonnes || 0;
      directActualTonnes += a.actualTonnes || 0;
      directPlannedFootage += a.footage || 0;
      directActualFootage += a.actualFootage || 0;
      directDuration += a.duration || 0;
      // Weight progress by duration
      directWeightedProgress += (a.progress || 0) * (a.duration || 1);
    });
    
    // Calculate rolled-up values (all descendant activities)
    let totalPlannedTonnes = 0;
    let totalActualTonnes = 0;
    let totalPlannedFootage = 0;
    let totalActualFootage = 0;
    let totalDuration = 0;
    let totalWeightedProgress = 0;
    let earliestStart = null;
    let latestEnd = null;
    
    allActivities.forEach(a => {
      totalPlannedTonnes += a.tonnes || 0;
      totalActualTonnes += a.actualTonnes || 0;
      totalPlannedFootage += a.footage || 0;
      totalActualFootage += a.actualFootage || 0;
      totalDuration += a.duration || 0;
      totalWeightedProgress += (a.progress || 0) * (a.duration || 1);
      
      const start = parseDate(a.startDate);
      const end = addDays(start, a.duration);
      if (!earliestStart || start < earliestStart) earliestStart = start;
      if (!latestEnd || end > latestEnd) latestEnd = end;
    });
    
    // Calculate variances
    const tonnesVariance = totalPlannedTonnes > 0 
      ? ((totalActualTonnes - totalPlannedTonnes) / totalPlannedTonnes * 100) 
      : 0;
    const footageVariance = totalPlannedFootage > 0 
      ? ((totalActualFootage - totalPlannedFootage) / totalPlannedFootage * 100) 
      : 0;
    
    return {
      // Direct values (this WBS only)
      direct: {
        activityCount: directActivities.length,
        plannedTonnes: directPlannedTonnes,
        actualTonnes: directActualTonnes,
        plannedFootage: directPlannedFootage,
        actualFootage: directActualFootage,
        totalDuration: directDuration,
        progress: directDuration > 0 ? Math.round(directWeightedProgress / directDuration) : 0
      },
      // Rolled-up values (including all descendants)
      rollup: {
        activityCount: allActivities.length,
        childWbsCount: childWbs.length,
        plannedTonnes: totalPlannedTonnes,
        actualTonnes: totalActualTonnes,
        plannedFootage: totalPlannedFootage,
        actualFootage: totalActualFootage,
        totalDuration: totalDuration,
        progress: totalDuration > 0 ? Math.round(totalWeightedProgress / totalDuration) : 0,
        startDate: earliestStart ? formatDate(earliestStart) : null,
        endDate: latestEnd ? formatDate(latestEnd) : null,
        calendarDuration: earliestStart && latestEnd ? daysBetween(earliestStart, latestEnd) : 0,
        tonnesVariance: Math.round(tonnesVariance),
        footageVariance: Math.round(footageVariance)
      }
    };
  };
  
  // Simple summary for backwards compatibility
  const getWbsSummary = (wbsId) => {
    const rollup = getWbsRollup(wbsId);
    if (!rollup) return null;
    
    return {
      startDate: rollup.rollup.startDate,
      endDate: rollup.rollup.endDate,
      duration: rollup.rollup.calendarDuration,
      progress: rollup.rollup.progress,
      activityCount: rollup.rollup.activityCount,
      totalTonnes: rollup.rollup.plannedTonnes
    };
  };
  
  const toggleWbsExpanded = (wbsId) => {
    setWbsElements(prev => prev.map(w => 
      w.id === wbsId ? { ...w, expanded: !w.expanded } : w
    ));
  };
  
  const toggleWbsGroupCollapsed = (groupKey) => {
    setCollapsedWbsGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupKey)) {
        newSet.delete(groupKey);
      } else {
        newSet.add(groupKey);
      }
      return newSet;
    });
  };
  
  const isWbsVisible = (wbsId) => {
    let current = getWbsElement(wbsId);
    while (current?.parentId) {
      const parent = getWbsElement(current.parentId);
      if (parent && !parent.expanded) return false;
      current = parent;
    }
    return true;
  };
  
  const saveWbs = () => {
    if (!wbsForm.code.trim() || !wbsForm.name.trim()) {
      alert('Please enter WBS code and name');
      return;
    }
    
    if (editingWbs) {
      setWbsElements(prev => prev.map(w => 
        w.id === editingWbs.id ? { ...w, ...wbsForm } : w
      ));
    } else {
      const newWbs = {
        id: `wbs-${Date.now()}`,
        ...wbsForm,
        expanded: true
      };
      setWbsElements(prev => [...prev, newWbs]);
    }
    
    setShowWbsModal(false);
    setEditingWbs(null);
    setWbsForm({ code: '', name: '', parentId: null, color: '#f59e0b' });
  };
  
  const deleteWbs = (wbsId) => {
    const descendants = getAllWbsDescendants(wbsId);
    const allIds = [wbsId, ...descendants.map(d => d.id)];
    
    const assignedActivities = activities.filter(a => allIds.includes(activityWbsAssignments[a.id]));
    
    if (assignedActivities.length > 0) {
      if (!window.confirm(`This WBS has ${assignedActivities.length} activities assigned. Delete anyway? Activities will become unassigned.`)) {
        return;
      }
      setActivityWbsAssignments(prev => {
        const updated = { ...prev };
        assignedActivities.forEach(a => delete updated[a.id]);
        return updated;
      });
    } else if (!window.confirm('Delete this WBS element and all children?')) {
      return;
    }
    
    setWbsElements(prev => prev.filter(w => !allIds.includes(w.id)));
  };
  
  const openEditWbs = (wbs) => {
    setEditingWbs(wbs);
    setWbsForm({
      code: wbs.code,
      name: wbs.name,
      parentId: wbs.parentId,
      color: wbs.color
    });
    setShowWbsModal(true);
  };
  
  const assignActivityToWbs = (activityId, wbsId) => {
    if (wbsId) {
      setActivityWbsAssignments(prev => ({ ...prev, [activityId]: wbsId }));
    } else {
      setActivityWbsAssignments(prev => {
        const updated = { ...prev };
        delete updated[activityId];
        return updated;
      });
    }
  };
  
  // Get hierarchically sorted WBS for display
  const sortedWbsElements = useMemo(() => {
    const result = [];
    const addWithChildren = (parentId, depth = 0) => {
      const items = wbsElements
        .filter(w => w.parentId === parentId)
        .sort((a, b) => a.code.localeCompare(b.code));
      
      items.forEach(item => {
        result.push({ ...item, depth });
        addWithChildren(item.id, depth + 1);
      });
    };
    addWithChildren(null);
    return result;
  }, [wbsElements]);
  
  // Summary of conflicts by resource
  const conflictSummary = useMemo(() => {
    const summary = {};
    resources.forEach(r => {
      const resourceConflicts_filtered = resourceConflicts.filter(c => c.resource.id === r.id);
      summary[r.id] = {
        resource: r,
        conflictWeeks: resourceConflicts_filtered.length,
        maxOverBy: resourceConflicts_filtered.length > 0 
          ? Math.max(...resourceConflicts_filtered.map(c => c.overBy))
          : 0
      };
    });
    return summary;
  }, [resourceConflicts, resources]);

  const getBaselineActivity = (activityId) => {
    if (!activeBaseline) return null;
    const baseline = baselines.find(b => b.id === activeBaseline);
    if (!baseline) return null;
    return baseline.activities.find(a => a.id === activityId);
  };

  // Calculate baseline variance for an activity
  const getBaselineVariance = (activity) => {
    const baselineActivity = getBaselineActivity(activity.id);
    if (!baselineActivity) return null;
    
    const currentStart = parseDate(activity.startDate);
    const baselineStart = parseDate(baselineActivity.startDate);
    const startVariance = daysBetween(baselineStart, currentStart);
    
    const durationVariance = activity.duration - baselineActivity.duration;
    const progressVariance = activity.progress - baselineActivity.progress;
    
    const currentEnd = addDays(currentStart, getCalendarDuration(activity));
    const baselineEnd = addDays(baselineStart, baselineActivity.duration + (baselineActivity.breaks || []).reduce((sum, b) => sum + b.duration, 0));
    const endVariance = daysBetween(baselineEnd, currentEnd);
    
    return {
      startVariance, // positive = started later than planned
      durationVariance, // positive = taking longer
      endVariance, // positive = finishing later
      progressVariance, // positive = ahead in progress
      baselineStart: baselineActivity.startDate,
      baselineEnd: formatDate(baselineEnd),
      baselineDuration: baselineActivity.duration
    };
  };

  // Generate timeline header data
  const timelineData = useMemo(() => {
    const projectStart = parseDate('2024-01-01');
    const projectEnd = parseDate('2024-12-31');
    const scaleFactor = ganttScale === 'week' ? 10 : ganttScale === 'month' ? 3 : 1;
    
    const data = {
      primary: [], // Top row (months/years)
      secondary: [] // Bottom row (days/weeks)
    };
    
    // Calculate visible range based on activities
    let minDate = projectStart;
    let maxDate = projectEnd;
    
    if (activities.length > 0) {
      const dates = activities.map(a => parseDate(a.startDate));
      const endDates = activities.map(a => addDays(parseDate(a.startDate), a.duration));
      minDate = new Date(Math.min(...dates));
      maxDate = new Date(Math.max(...endDates));
      // Add padding
      minDate = addDays(minDate, -14);
      maxDate = addDays(maxDate, 30);
    }
    
    // Generate based on timeline scale
    if (timelineScale === 'shifts') {
      // Show day/night shifts
      let currentDate = new Date(projectStart);
      let position = 0;
      while (currentDate <= maxDate) {
        const dayStart = daysBetween(projectStart, currentDate) * scaleFactor;
        // Day shift
        data.secondary.push({
          label: 'D',
          position: dayStart,
          width: scaleFactor * 0.5,
          isDay: true
        });
        // Night shift
        data.secondary.push({
          label: 'N',
          position: dayStart + scaleFactor * 0.5,
          width: scaleFactor * 0.5,
          isDay: false
        });
        
        // Add day label to primary
        if (currentDate.getDate() === 1 || currentDate.getDay() === 1) {
          data.primary.push({
            label: currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            position: dayStart,
            width: scaleFactor * 7
          });
        }
        
        currentDate = addDays(currentDate, 1);
      }
    } else if (timelineScale === 'days') {
      // Show individual days
      let currentDate = new Date(projectStart);
      while (currentDate <= maxDate) {
        const dayStart = daysBetween(projectStart, currentDate) * scaleFactor;
        const dayNum = currentDate.getDate();
        const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;
        
        data.secondary.push({
          label: dayNum.toString(),
          position: dayStart,
          width: scaleFactor,
          isWeekend
        });
        
        // Add month label to primary row at start of each month
        if (dayNum === 1) {
          const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
          data.primary.push({
            label: currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
            position: dayStart,
            width: daysInMonth * scaleFactor
          });
        }
        
        currentDate = addDays(currentDate, 1);
      }
    } else if (timelineScale === 'weeks') {
      // Show weeks
      let currentDate = new Date(projectStart);
      // Align to Monday
      while (currentDate.getDay() !== 1) {
        currentDate = addDays(currentDate, -1);
      }
      
      let weekNum = 1;
      while (currentDate <= maxDate) {
        const weekStart = daysBetween(projectStart, currentDate) * scaleFactor;
        const weekLabel = `W${weekNum}`;
        const dateLabel = currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        data.secondary.push({
          label: dateLabel,
          sublabel: weekLabel,
          position: weekStart,
          width: 7 * scaleFactor
        });
        
        // Add month to primary row
        if (currentDate.getDate() <= 7) {
          const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
          data.primary.push({
            label: currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
            position: weekStart,
            width: daysInMonth * scaleFactor
          });
        }
        
        currentDate = addDays(currentDate, 7);
        weekNum++;
      }
    } else if (timelineScale === 'months') {
      // Show months
      let currentDate = new Date(projectStart.getFullYear(), projectStart.getMonth(), 1);
      
      while (currentDate <= maxDate) {
        const monthStart = daysBetween(projectStart, currentDate) * scaleFactor;
        const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
        
        data.secondary.push({
          label: currentDate.toLocaleDateString('en-US', { month: 'short' }),
          position: monthStart,
          width: daysInMonth * scaleFactor
        });
        
        // Add year to primary row
        if (currentDate.getMonth() === 0) {
          data.primary.push({
            label: currentDate.getFullYear().toString(),
            position: monthStart,
            width: (currentDate.getFullYear() % 4 === 0 ? 366 : 365) * scaleFactor
          });
        }
        
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
      }
    } else if (timelineScale === 'years') {
      // Show years
      let currentYear = projectStart.getFullYear();
      const endYear = maxDate.getFullYear();
      
      while (currentYear <= endYear) {
        const yearStart = new Date(currentYear, 0, 1);
        const yearStartPos = daysBetween(projectStart, yearStart) * scaleFactor;
        const daysInYear = currentYear % 4 === 0 ? 366 : 365;
        
        data.secondary.push({
          label: currentYear.toString(),
          position: yearStartPos,
          width: daysInYear * scaleFactor
        });
        
        // Add quarters to primary
        for (let q = 0; q < 4; q++) {
          const quarterStart = new Date(currentYear, q * 3, 1);
          const quarterPos = daysBetween(projectStart, quarterStart) * scaleFactor;
          const quarterDays = q === 0 ? 90 : q === 1 ? 91 : q === 2 ? 92 : 92;
          
          data.primary.push({
            label: `Q${q + 1}`,
            position: quarterPos,
            width: quarterDays * scaleFactor
          });
        }
        
        currentYear++;
      }
    }
    
    return data;
  }, [activities, ganttScale, timelineScale]);

  // Filtered activities
  const filteredActivities = useMemo(() => {
    return activities.filter(a => {
      // Text/select filters
      const matchesZone = filterZone === 'all' || a.zone === filterZone;
      const matchesType = filterType === 'all' || a.type === filterType;
      const matchesSearch = a.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesName = !filterName || a.name.toLowerCase().includes(filterName.toLowerCase());
      const matchesLevel = filterLevel === 'all' || a.level === parseInt(filterLevel);
      const matchesCrew = filterCrew === 'all' || a.crew === filterCrew;
      const matchesEquipment = filterEquipment === 'all' || a.equipment === filterEquipment;
      const matchesWbs = filterWbs === 'all' || activityWbsAssignments[a.id] === filterWbs;
      
      // Date range filters
      const activityDate = parseDate(a.startDate);
      const matchesDateFrom = !filterStartDateFrom || activityDate >= parseDate(filterStartDateFrom);
      const matchesDateTo = !filterStartDateTo || activityDate <= parseDate(filterStartDateTo);
      
      // Numeric range filters
      const matchesDurationMin = !filterDurationMin || a.duration >= parseInt(filterDurationMin);
      const matchesDurationMax = !filterDurationMax || a.duration <= parseInt(filterDurationMax);
      const matchesTonnesMin = !filterTonnesMin || a.tonnes >= parseInt(filterTonnesMin);
      const matchesTonnesMax = !filterTonnesMax || a.tonnes <= parseInt(filterTonnesMax);
      const matchesGradeMin = !filterGradeMin || a.grade >= parseFloat(filterGradeMin);
      const matchesGradeMax = !filterGradeMax || a.grade <= parseFloat(filterGradeMax);
      const matchesProgressMin = !filterProgressMin || a.progress >= parseInt(filterProgressMin);
      const matchesProgressMax = !filterProgressMax || a.progress <= parseInt(filterProgressMax);
      
      return matchesZone && matchesType && matchesSearch && matchesName && matchesLevel &&
             matchesCrew && matchesEquipment && matchesWbs && matchesDateFrom && matchesDateTo &&
             matchesDurationMin && matchesDurationMax && matchesTonnesMin && matchesTonnesMax &&
             matchesGradeMin && matchesGradeMax && matchesProgressMin && matchesProgressMax;
    });
  }, [activities, filterZone, filterType, searchTerm, filterName, filterLevel, filterCrew, filterEquipment, filterWbs,
      filterStartDateFrom, filterStartDateTo, filterDurationMin, filterDurationMax,
      filterTonnesMin, filterTonnesMax, filterGradeMin, filterGradeMax, filterProgressMin, filterProgressMax, activityWbsAssignments]);

  // Get unique values for dropdown filters
  const uniqueLevels = useMemo(() => [...new Set(activities.map(a => a.level))].sort((a, b) => b - a), [activities]);
  
  // Combine existing crews from activities with crew-type resources
  const uniqueCrews = useMemo(() => {
    const fromActivities = activities.map(a => a.crew).filter(c => c);
    const fromResources = resources.filter(r => r.type === 'crew').map(r => r.name);
    return [...new Set([...fromActivities, ...fromResources])].sort();
  }, [activities, resources]);
  
  // Combine existing equipment from activities with equipment-type resources
  const uniqueEquipment = useMemo(() => {
    const fromActivities = activities.map(a => a.equipment).filter(e => e);
    const fromResources = resources.filter(r => r.type === 'equipment').map(r => r.name);
    return [...new Set([...fromActivities, ...fromResources])].sort();
  }, [activities, resources]);

  // Get resources by type for dropdowns
  const crewResources = useMemo(() => resources.filter(r => r.type === 'crew'), [resources]);
  const equipmentResources = useMemo(() => resources.filter(r => r.type === 'equipment'), [resources]);

  // Clear all filters function
  const clearAllFilters = () => {
    setFilterZone('all');
    setFilterType('all');
    setFilterName('');
    setFilterLevel('all');
    setFilterStartDateFrom('');
    setFilterStartDateTo('');
    setFilterDurationMin('');
    setFilterDurationMax('');
    setFilterTonnesMin('');
    setFilterTonnesMax('');
    setFilterGradeMin('');
    setFilterGradeMax('');
    setFilterProgressMin('');
    setFilterProgressMax('');
    setFilterCrew('all');
    setFilterEquipment('all');
  };

  // Check if any filters are active
  const hasActiveFilters = filterZone !== 'all' || filterType !== 'all' || filterName || filterLevel !== 'all' ||
    filterStartDateFrom || filterStartDateTo || filterDurationMin || filterDurationMax ||
    filterTonnesMin || filterTonnesMax || filterGradeMin || filterGradeMax ||
    filterProgressMin || filterProgressMax || filterCrew !== 'all' || filterEquipment !== 'all';

  // S-Curve data calculation
  const [sCurveMetric, setSCurveMetric] = useState('tonnes'); // tonnes, footage, progress, activities
  
  const sCurveData = useMemo(() => {
    // Get project date range
    const allDates = activities.flatMap(a => {
      const start = parseDate(a.startDate);
      const end = addDays(start, getCalendarDuration(a));
      return [start, end];
    });
    
    if (allDates.length === 0) return [];
    
    const projectStart = new Date(Math.min(...allDates));
    const projectEnd = new Date(Math.max(...allDates));
    const today = new Date();
    
    // Calculate current performance index (SPI) for forecasting
    let totalPlannedToDate = 0;
    let totalActualToDate = 0;
    
    activities.forEach(activity => {
      const actStart = parseDate(activity.startDate);
      const actDuration = getCalendarDuration(activity);
      const actEnd = addDays(actStart, actDuration);
      
      // Planned progress to date
      if (today >= actEnd) {
        totalPlannedToDate += 100;
      } else if (today >= actStart) {
        const daysElapsed = daysBetween(actStart, today);
        totalPlannedToDate += Math.min(100, (daysElapsed / actDuration) * 100);
      }
      
      // Actual progress
      totalActualToDate += activity.progress || 0;
    });
    
    const spiRatio = totalPlannedToDate > 0 ? totalActualToDate / totalPlannedToDate : 1;
    
    // Generate weekly data points
    const dataPoints = [];
    let currentDate = new Date(projectStart);
    
    // Add a point before project start
    currentDate = addDays(projectStart, -7);
    
    while (currentDate <= addDays(projectEnd, 14)) {
      let plannedTonnes = 0;
      let actualTonnes = 0;
      let plannedFootage = 0;
      let actualFootage = 0;
      let plannedProgress = 0;
      let actualProgress = 0;
      let plannedActivities = 0;
      let actualActivities = 0;
      
      activities.forEach(activity => {
        const actStart = parseDate(activity.startDate);
        const actDuration = getCalendarDuration(activity);
        const actEnd = addDays(actStart, actDuration);
        
        // Calculate planned cumulative values
        if (currentDate >= actEnd) {
          // Activity should be complete by this date
          plannedTonnes += activity.tonnes || 0;
          plannedFootage += activity.footage || 0;
          plannedProgress += 100;
          plannedActivities += 1;
        } else if (currentDate >= actStart && currentDate < actEnd) {
          // Activity is in progress
          const daysElapsed = daysBetween(actStart, currentDate);
          const progressPct = Math.min(100, (daysElapsed / actDuration) * 100);
          plannedTonnes += (activity.tonnes || 0) * (progressPct / 100);
          plannedFootage += (activity.footage || 0) * (progressPct / 100);
          plannedProgress += progressPct;
          plannedActivities += progressPct / 100;
        }
        // else: activity hasn't started yet, contributes 0
        
        // Calculate actual cumulative values based on current progress
        const actualProgressPct = activity.progress || 0;
        
        // Estimate when actual progress was achieved
        // Assume linear progress - actual progress achieved proportionally through duration
        const actualDaysWorked = (actualProgressPct / 100) * actDuration;
        const actualProgressDate = addDays(actStart, actualDaysWorked);
        
        if (currentDate >= actualProgressDate || actualProgressPct === 100) {
          // Full actual progress achieved by this point
          actualTonnes += activity.actualTonnes || (activity.tonnes || 0) * (actualProgressPct / 100);
          actualFootage += activity.actualFootage || (activity.footage || 0) * (actualProgressPct / 100);
          actualProgress += actualProgressPct;
          actualActivities += actualProgressPct / 100;
        } else if (currentDate >= actStart && currentDate < actualProgressDate) {
          // Partial actual progress
          const actualDaysElapsed = daysBetween(actStart, currentDate);
          const partialPct = actualDaysWorked > 0 ? (actualDaysElapsed / actualDaysWorked) * actualProgressPct : 0;
          actualTonnes += (activity.actualTonnes || (activity.tonnes || 0) * (actualProgressPct / 100)) * (partialPct / actualProgressPct);
          actualFootage += (activity.actualFootage || (activity.footage || 0) * (actualProgressPct / 100)) * (partialPct / actualProgressPct);
          actualProgress += partialPct;
          actualActivities += partialPct / 100;
        }
      });
      
      // Calculate averages for progress
      const avgPlannedProgress = activities.length > 0 ? plannedProgress / activities.length : 0;
      const avgActualProgress = activities.length > 0 ? actualProgress / activities.length : 0;
      
      // Calculate forecast (only for future dates)
      const isFuture = currentDate > today;
      const isPast = currentDate <= today;
      
      // Forecast uses planned values adjusted by SPI
      let forecastTonnes = null;
      let forecastFootage = null;
      let forecastProgress = null;
      let forecastActivities = null;
      
      if (isFuture) {
        forecastTonnes = plannedTonnes * spiRatio;
        forecastFootage = plannedFootage * spiRatio;
        forecastProgress = avgPlannedProgress * spiRatio;
        forecastActivities = plannedActivities * spiRatio;
      }
      
      dataPoints.push({
        date: formatDate(currentDate),
        dateLabel: currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        isToday: formatDate(currentDate) === formatDate(today),
        isFuture,
        plannedTonnes: Math.round(plannedTonnes),
        actualTonnes: isPast ? Math.round(actualTonnes) : null,
        forecastTonnes: forecastTonnes !== null ? Math.round(forecastTonnes) : null,
        plannedFootage: Math.round(plannedFootage),
        actualFootage: isPast ? Math.round(actualFootage) : null,
        forecastFootage: forecastFootage !== null ? Math.round(forecastFootage) : null,
        plannedProgress: Math.round(avgPlannedProgress * 10) / 10,
        actualProgress: isPast ? Math.round(avgActualProgress * 10) / 10 : null,
        forecastProgress: forecastProgress !== null ? Math.round(forecastProgress * 10) / 10 : null,
        plannedActivities: Math.round(plannedActivities * 10) / 10,
        actualActivities: isPast ? Math.round(actualActivities * 10) / 10 : null,
        forecastActivities: forecastActivities !== null ? Math.round(forecastActivities * 10) / 10 : null,
        variance: sCurveMetric === 'tonnes' ? actualTonnes - plannedTonnes :
                  sCurveMetric === 'footage' ? actualFootage - plannedFootage :
                  sCurveMetric === 'progress' ? avgActualProgress - avgPlannedProgress :
                  actualActivities - plannedActivities
      });
      
      currentDate = addDays(currentDate, 7); // Weekly intervals
    }
    
    return dataPoints;
  }, [activities, sCurveMetric]);

  // Find today's date label for reference line
  const todayLabel = useMemo(() => {
    const todayPoint = sCurveData.find(d => d.isToday);
    return todayPoint?.dateLabel || formatDate(new Date());
  }, [sCurveData]);

  // S-Curve summary statistics
  const sCurveSummary = useMemo(() => {
    const totalPlannedTonnes = activities.reduce((sum, a) => sum + (a.tonnes || 0), 0);
    const totalActualTonnes = activities.reduce((sum, a) => sum + (a.actualTonnes || 0), 0);
    const totalPlannedFootage = activities.filter(a => a.type === 'development').reduce((sum, a) => sum + (a.footage || 0), 0);
    const totalActualFootage = activities.filter(a => a.type === 'development').reduce((sum, a) => sum + (a.actualFootage || 0), 0);
    const avgProgress = activities.length > 0 ? activities.reduce((sum, a) => sum + a.progress, 0) / activities.length : 0;
    
    // Calculate expected progress based on schedule
    const today = new Date();
    let expectedProgress = 0;
    activities.forEach(a => {
      const start = parseDate(a.startDate);
      const end = addDays(start, getCalendarDuration(a));
      if (today >= end) {
        expectedProgress += 100;
      } else if (today >= start) {
        const elapsed = daysBetween(start, today);
        const duration = getCalendarDuration(a);
        expectedProgress += (elapsed / duration) * 100;
      }
    });
    expectedProgress = activities.length > 0 ? expectedProgress / activities.length : 0;
    
    return {
      totalPlannedTonnes,
      totalActualTonnes,
      tonnesVariance: totalActualTonnes - totalPlannedTonnes,
      tonnesVariancePct: totalPlannedTonnes > 0 ? ((totalActualTonnes - totalPlannedTonnes) / totalPlannedTonnes * 100) : 0,
      totalPlannedFootage,
      totalActualFootage,
      footageVariance: totalActualFootage - totalPlannedFootage,
      footageVariancePct: totalPlannedFootage > 0 ? ((totalActualFootage - totalPlannedFootage) / totalPlannedFootage * 100) : 0,
      avgProgress,
      expectedProgress,
      progressVariance: avgProgress - expectedProgress,
      activitiesComplete: activities.filter(a => a.progress === 100).length,
      activitiesInProgress: activities.filter(a => a.progress > 0 && a.progress < 100).length,
      activitiesNotStarted: activities.filter(a => a.progress === 0).length
    };
  }, [activities]);

  // Critical path calculation
  const criticalPathData = useMemo(() => calculateCriticalPath(activities), [activities]);
  const criticalActivities = useMemo(() => {
    return [...criticalPathData.values()].filter(a => a.slack === 0).map(a => a.id);
  }, [criticalPathData]);

  // Statistics
  const stats = useMemo(() => {
    const totalTonnes = activities.reduce((sum, a) => sum + a.tonnes, 0);
    const oreTonnes = activities.filter(a => !a.waste && a.grade > 0).reduce((sum, a) => sum + a.tonnes, 0);
    const wasteTonnes = activities.filter(a => a.waste).reduce((sum, a) => sum + a.tonnes, 0);
    const avgGrade = activities.filter(a => a.grade > 0).reduce((sum, a, _, arr) => sum + a.grade / arr.length, 0);
    const metalContent = activities.reduce((sum, a) => sum + (a.tonnes * a.grade / 1000), 0);
    const completedActivities = activities.filter(a => a.progress === 100).length;
    const inProgressActivities = activities.filter(a => a.progress > 0 && a.progress < 100).length;
    const scheduledActivities = activities.filter(a => a.progress === 0).length;
    
    return { totalTonnes, oreTonnes, wasteTonnes, avgGrade, metalContent, completedActivities, inProgressActivities, scheduledActivities };
  }, [activities]);

  // Monthly production data for charts
  const monthlyData = useMemo(() => {
    const months = {};
    activities.forEach(a => {
      const month = a.startDate.substring(0, 7);
      if (!months[month]) months[month] = { month, ore: 0, waste: 0, metal: 0 };
      if (a.waste) {
        months[month].waste += a.tonnes;
      } else if (a.grade > 0) {
        months[month].ore += a.tonnes;
        months[month].metal += a.tonnes * a.grade / 1000;
      }
    });
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
  }, [activities]);

  // Zone breakdown
  const zoneData = useMemo(() => {
    const zones = {};
    activities.forEach(a => {
      if (!zones[a.zone]) zones[a.zone] = { name: a.zone, tonnes: 0, activities: 0 };
      zones[a.zone].tonnes += a.tonnes;
      zones[a.zone].activities++;
    });
    return Object.values(zones);
  }, [activities]);

  // Activity handlers
  const handleAddActivity = () => {
    setSelectedActivity({
      id: Math.max(...activities.map(a => a.id), 0) + 1,
      name: '',
      type: 'development',
      zone: 'North',
      level: 1400,
      startDate: formatDate(new Date()),
      duration: 14,
      tonnes: 0,
      grade: 0,
      waste: false,
      progress: 0,
      dependencies: [],
      crew: '',
      equipment: '',
      breaks: [],
      footage: 0,
      actualTonnes: 0,
      actualFootage: 0,
      comment: ''
    });
    setIsModalOpen(true);
  };

  const handleEditActivity = (activity) => {
    setSelectedActivity({ 
      ...activity, 
      breaks: activity.breaks || [],
      footage: activity.footage || 0,
      actualTonnes: activity.actualTonnes || 0,
      actualFootage: activity.actualFootage || 0,
      comment: activity.comment || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveActivity = () => {
    if (selectedActivity.id && activities.find(a => a.id === selectedActivity.id)) {
      setActivities(activities.map(a => a.id === selectedActivity.id ? selectedActivity : a));
    } else {
      setActivities([...activities, selectedActivity]);
    }
    setIsModalOpen(false);
    setSelectedActivity(null);
  };

  const handleDeleteActivity = (id) => {
    setActivities(activities.filter(a => a.id !== id));
    // Remove dependencies
    setActivities(prev => prev.map(a => ({
      ...a,
      dependencies: a.dependencies.filter(d => d !== id)
    })));
  };

  // Export to Excel function - exports all tabs to multi-sheet workbook
  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();
    
    // 1. Dashboard Summary Sheet
    const dashboardData = [
      ['MINING SCHEDULER - PROJECT SUMMARY'],
      ['Generated:', new Date().toLocaleString()],
      [],
      ['KEY METRICS'],
      ['Metric', 'Value'],
      ['Total Activities', activities.length],
      ['Completed', activities.filter(a => a.progress === 100).length],
      ['In Progress', activities.filter(a => a.progress > 0 && a.progress < 100).length],
      ['Not Started', activities.filter(a => a.progress === 0).length],
      [],
      ['Total Planned Tonnes', activities.reduce((sum, a) => sum + (a.tonnes || 0), 0)],
      ['Total Actual Tonnes', activities.reduce((sum, a) => sum + (a.actualTonnes || 0), 0)],
      ['Total Planned Footage (m)', activities.reduce((sum, a) => sum + (a.footage || 0), 0)],
      ['Total Actual Footage (m)', activities.reduce((sum, a) => sum + (a.actualFootage || 0), 0)],
      [],
      ['Development Activities', activities.filter(a => a.type === 'development').length],
      ['Production Activities', activities.filter(a => a.type === 'production').length],
      [],
      ['ZONE BREAKDOWN'],
      ['Zone', 'Activities', 'Planned Tonnes', 'Actual Tonnes', 'Progress %'],
      ...['North', 'South', 'East', 'West'].map(zone => {
        const zoneActs = activities.filter(a => a.zone === zone);
        const totalDuration = zoneActs.reduce((sum, a) => sum + (a.duration || 0), 0);
        const weightedProgress = zoneActs.reduce((sum, a) => sum + (a.progress || 0) * (a.duration || 1), 0);
        return [
          zone,
          zoneActs.length,
          zoneActs.reduce((sum, a) => sum + (a.tonnes || 0), 0),
          zoneActs.reduce((sum, a) => sum + (a.actualTonnes || 0), 0),
          totalDuration > 0 ? Math.round(weightedProgress / totalDuration) : 0
        ];
      })
    ];
    const wsDashboard = XLSX.utils.aoa_to_sheet(dashboardData);
    wsDashboard['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsDashboard, 'Dashboard');
    
    // 2. Activities Sheet
    const activitiesData = [
      ['ID', 'Name', 'Type', 'Zone', 'Level', 'Start Date', 'Duration (days)', 'Plan Tonnes', 'Actual Tonnes', 
       'Grade (g/t)', 'Waste', 'Plan Footage (m)', 'Actual Footage (m)', 'Progress %', 'Crew', 'Equipment', 
       'Dependencies', 'WBS Code', 'WBS Name', 'Comment'],
      ...activities.map(a => {
        const wbs = activityWbsAssignments[a.id] ? wbsElements.find(w => w.id === activityWbsAssignments[a.id]) : null;
        return [
          a.id,
          a.name,
          a.type,
          a.zone,
          a.level,
          a.startDate,
          a.duration,
          a.tonnes || 0,
          a.actualTonnes || 0,
          a.grade || 0,
          a.waste ? 'Yes' : 'No',
          a.footage || 0,
          a.actualFootage || 0,
          a.progress,
          a.crew,
          a.equipment,
          a.dependencies.join(', '),
          wbs ? wbs.code : '',
          wbs ? wbs.name : '',
          a.comment || ''
        ];
      })
    ];
    const wsActivities = XLSX.utils.aoa_to_sheet(activitiesData);
    wsActivities['!cols'] = [
      { wch: 5 }, { wch: 30 }, { wch: 12 }, { wch: 8 }, { wch: 6 }, { wch: 12 }, { wch: 10 },
      { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 6 }, { wch: 12 }, { wch: 12 }, { wch: 10 },
      { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 20 }, { wch: 30 }
    ];
    XLSX.utils.book_append_sheet(wb, wsActivities, 'Activities');
    
    // 3. Schedule/Gantt Sheet
    const scheduleData = [
      ['SCHEDULE DETAILS'],
      [],
      ['Activity', 'Start Date', 'End Date', 'Duration', 'Progress', 'Dependencies', 'Critical Path'],
      ...activities.map(a => {
        const endDate = addDays(parseDate(a.startDate), a.duration);
        const isCritical = criticalActivities.includes(a.id);
        return [
          a.name,
          a.startDate,
          formatDate(endDate),
          a.duration,
          a.progress + '%',
          a.dependencies.map(d => activities.find(act => act.id === d)?.name || d).join(', '),
          isCritical ? 'Yes' : 'No'
        ];
      })
    ];
    const wsSchedule = XLSX.utils.aoa_to_sheet(scheduleData);
    wsSchedule['!cols'] = [{ wch: 35 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 40 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsSchedule, 'Schedule');
    
    // 4. S-Curve Data Sheet
    let cumPlannedTonnes = 0;
    let cumActualTonnes = 0;
    let cumPlannedFootage = 0;
    let cumActualFootage = 0;
    const sCurveExport = sCurveData.map(d => {
      cumPlannedTonnes += d.plannedTonnes || 0;
      cumActualTonnes += d.actualTonnes || 0;
      cumPlannedFootage += d.plannedFootage || 0;
      cumActualFootage += d.actualFootage || 0;
      return {
        'Date': d.date,
        'Planned Tonnes': d.plannedTonnes,
        'Actual Tonnes': d.actualTonnes,
        'Forecast Tonnes': d.forecastTonnes,
        'Cum Plan Tonnes': cumPlannedTonnes,
        'Cum Actual Tonnes': cumActualTonnes,
        'Planned Meters': d.plannedFootage,
        'Actual Meters': d.actualFootage,
        'Cum Plan Meters': cumPlannedFootage,
        'Cum Actual Meters': cumActualFootage,
        'Plan Progress %': d.plannedProgress,
        'Actual Progress %': d.actualProgress
      };
    });
    const wsSCurve = XLSX.utils.json_to_sheet(sCurveExport);
    wsSCurve['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsSCurve, 'S-Curve Data');
    
    // 5. Resources Sheet
    const resourcesData = [
      ['RESOURCES'],
      [],
      ['ID', 'Name', 'Type', 'Capacity', 'Unit', 'Peak Usage', 'Peak Utilization %'],
      ...resources.map(r => {
        const maxUsage = Math.max(...resourceUtilization.map(w => w[`resource_${r.id}`] || 0), 0);
        const utilizationPct = r.capacity > 0 ? Math.round((maxUsage / r.capacity) * 100) : 0;
        return [
          r.id,
          r.name,
          r.type,
          r.capacity,
          r.unit,
          maxUsage,
          utilizationPct
        ];
      }),
      [],
      [],
      ['RESOURCE ASSIGNMENTS'],
      [],
      ['Activity', 'Resource', 'Quantity'],
      ...Object.entries(resourceAssignments).flatMap(([actId, assignments]) => {
        const activity = activities.find(a => a.id === parseInt(actId));
        return (assignments || []).map(assign => {
          const resource = resources.find(r => r.id === assign.resourceId);
          return [
            activity?.name || actId,
            resource?.name || assign.resourceId,
            assign.quantity
          ];
        });
      })
    ];
    const wsResources = XLSX.utils.aoa_to_sheet(resourcesData);
    wsResources['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsResources, 'Resources');
    
    // 6. WBS Roll-up Sheet
    const wbsData = [
      ['WBS HIERARCHICAL ROLL-UP'],
      [],
      ['Code', 'Name', 'Parent', 'Depth', 'Direct Acts', 'Total Acts', 'Plan Tonnes', 'Actual Tonnes', 
       'Tonnes Var %', 'Plan Footage', 'Actual Footage', 'Footage Var %', 'Work Days', 'Progress %'],
      ...sortedWbsElements.map(wbs => {
        const rollup = getWbsRollup(wbs.id);
        if (!rollup) return [wbs.code, wbs.name, wbs.parentId || '', wbs.depth, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const parent = wbs.parentId ? wbsElements.find(w => w.id === wbs.parentId) : null;
        return [
          wbs.code,
          wbs.name,
          parent ? parent.code : '',
          wbs.depth,
          rollup.direct.activityCount,
          rollup.rollup.activityCount,
          rollup.rollup.plannedTonnes,
          rollup.rollup.actualTonnes,
          rollup.rollup.tonnesVariance,
          rollup.rollup.plannedFootage,
          rollup.rollup.actualFootage,
          rollup.rollup.footageVariance,
          rollup.rollup.totalDuration,
          rollup.rollup.progress
        ];
      }),
      [],
      ['Unassigned Activities:', activities.filter(a => !activityWbsAssignments[a.id]).length]
    ];
    const wsWbs = XLSX.utils.aoa_to_sheet(wbsData);
    wsWbs['!cols'] = [{ wch: 8 }, { wch: 25 }, { wch: 8 }, { wch: 6 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, wsWbs, 'WBS Roll-up');
    
    // 7. Monte Carlo Results Sheet (if simulation has been run)
    if (mcStats) {
      const mcData = [
        ['MONTE CARLO SIMULATION RESULTS'],
        [],
        ['Iterations:', mcResults?.length || 0],
        [],
        ['NPV STATISTICS ($M)'],
        ['Metric', 'Value'],
        ['Mean NPV', mcStats.npv?.mean?.toFixed(2)],
        ['Median NPV', mcStats.npv?.median?.toFixed(2)],
        ['Std Dev', mcStats.npv?.stdDev?.toFixed(2)],
        ['Min NPV', mcStats.npv?.min?.toFixed(2)],
        ['Max NPV', mcStats.npv?.max?.toFixed(2)],
        ['P10', mcStats.npv?.p10?.toFixed(2)],
        ['P50', mcStats.npv?.p50?.toFixed(2)],
        ['P90', mcStats.npv?.p90?.toFixed(2)],
        [],
        ['Probability of Profit', (mcStats.probabilityOfProfit || 0).toFixed(1) + '%'],
        [],
        ['NSR STATISTICS ($M)'],
        ['Mean NSR', mcStats.nsr?.mean?.toFixed(2)],
        ['Std Dev', mcStats.nsr?.stdDev?.toFixed(2)],
        [],
        ['HISTOGRAM DATA (NPV)'],
        ['Bin ($M)', 'Frequency'],
        ...(mcStats.histogram || []).map(h => [h.binMid?.toFixed(2), h.count])
      ];
      const wsMC = XLSX.utils.aoa_to_sheet(mcData);
      wsMC['!cols'] = [{ wch: 20 }, { wch: 15 }];
      XLSX.utils.book_append_sheet(wb, wsMC, 'Monte Carlo');
    }
    
    // 8. Baselines Sheet (if baselines exist)
    if (baselines.length > 0) {
      const baselineData = [
        ['SCHEDULE BASELINES'],
        [],
        ['Baseline Name', 'Created', 'Activities'],
        ...baselines.map(b => [b.name, b.createdAt, b.activities.length]),
        [],
        [],
        ['CURRENT BASELINE COMPARISON'],
        ...(activeBaseline ? [
          [],
          ['Active Baseline:', baselines.find(b => b.id === activeBaseline)?.name || activeBaseline],
          [],
          ['Activity', 'Baseline Start', 'Current Start', 'Start Var', 'Baseline End', 'Current End', 'End Var'],
          ...activities.map(a => {
            const baseline = baselines.find(b => b.id === activeBaseline);
            const baselineAct = baseline?.activities.find(ba => ba.id === a.id);
            if (!baselineAct) return null;
            const currentEnd = formatDate(addDays(parseDate(a.startDate), a.duration));
            const baselineEnd = formatDate(addDays(parseDate(baselineAct.startDate), baselineAct.duration));
            const startVar = daysBetween(parseDate(baselineAct.startDate), parseDate(a.startDate));
            const endVar = daysBetween(parseDate(baselineEnd), parseDate(currentEnd));
            return [a.name, baselineAct.startDate, a.startDate, startVar, baselineEnd, currentEnd, endVar];
          }).filter(Boolean)
        ] : [['No active baseline selected']])
      ];
      const wsBaselines = XLSX.utils.aoa_to_sheet(baselineData);
      wsBaselines['!cols'] = [{ wch: 35 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 10 }];
      XLSX.utils.book_append_sheet(wb, wsBaselines, 'Baselines');
    }
    
    // 9. Resource Conflicts Sheet
    if (resourceConflicts.length > 0) {
      const conflictData = [
        ['RESOURCE CONFLICTS'],
        [],
        ['Week Start', 'Resource', 'Required', 'Available', 'Overload', 'Activities'],
        ...resourceConflicts.map(c => [
          c.weekStart,
          c.resource.name,
          c.required,
          c.available,
          c.required - c.available,
          c.activities.map(a => a.name).join(', ')
        ])
      ];
      const wsConflicts = XLSX.utils.aoa_to_sheet(conflictData);
      wsConflicts['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 50 }];
      XLSX.utils.book_append_sheet(wb, wsConflicts, 'Resource Conflicts');
    }
    
    // Generate and download the file
    const fileName = `mining-schedule-export-${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // Import from Excel/CSV functions
  const handleImportFile = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    setImportError(null);
    setImportPreview(null);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        const preview = {
          activities: [],
          resources: [],
          wbs: [],
          fileName: file.name,
          sheets: workbook.SheetNames
        };
        
        // Parse Activities sheet
        if (workbook.SheetNames.includes('Activities')) {
          const sheet = workbook.Sheets['Activities'];
          const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          
          preview.activities = rows.map((row, idx) => {
            // Handle various column name formats
            const parseNum = (val) => {
              if (val === '' || val === null || val === undefined) return 0;
              const num = parseFloat(val);
              return isNaN(num) ? 0 : num;
            };
            
            const parseBool = (val) => {
              if (typeof val === 'boolean') return val;
              if (typeof val === 'string') {
                return val.toLowerCase() === 'yes' || val.toLowerCase() === 'true' || val === '1';
              }
              return !!val;
            };
            
            const parseDeps = (val) => {
              if (!val || val === '') return [];
              if (Array.isArray(val)) return val.map(Number).filter(n => !isNaN(n));
              return String(val).split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
            };
            
            return {
              id: parseNum(row['ID'] || row['id']) || (Date.now() + idx),
              name: row['Name'] || row['name'] || `Activity ${idx + 1}`,
              type: (row['Type'] || row['type'] || 'development').toLowerCase(),
              zone: row['Zone'] || row['zone'] || 'North',
              level: parseNum(row['Level'] || row['level']) || 1450,
              startDate: row['Start Date'] || row['startDate'] || row['Start'] || formatDate(new Date()),
              duration: parseNum(row['Duration (days)'] || row['Duration'] || row['duration']) || 1,
              tonnes: parseNum(row['Plan Tonnes'] || row['Tonnes'] || row['tonnes']),
              actualTonnes: parseNum(row['Actual Tonnes'] || row['actualTonnes']),
              grade: parseNum(row['Grade (g/t)'] || row['Grade'] || row['grade']),
              waste: parseBool(row['Waste'] || row['waste']),
              footage: parseNum(row['Plan Footage (m)'] || row['Footage'] || row['footage']),
              actualFootage: parseNum(row['Actual Footage (m)'] || row['actualFootage']),
              progress: Math.min(100, Math.max(0, parseNum(row['Progress %'] || row['Progress'] || row['progress']))),
              crew: row['Crew'] || row['crew'] || '',
              equipment: row['Equipment'] || row['equipment'] || '',
              dependencies: parseDeps(row['Dependencies'] || row['dependencies']),
              comment: row['Comment'] || row['comment'] || row['Notes'] || '',
              breaks: []
            };
          }).filter(a => a.name && a.name.trim());
        }
        
        // Parse Resources sheet
        if (workbook.SheetNames.includes('Resources')) {
          const sheet = workbook.Sheets['Resources'];
          const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          
          // Filter to only resource definition rows (skip headers and assignment sections)
          const resourceRows = rows.filter(row => {
            const name = row['Name'] || row['name'];
            const type = row['Type'] || row['type'];
            return name && type && (type === 'equipment' || type === 'crew' || type === 'material');
          });
          
          preview.resources = resourceRows.map((row, idx) => ({
            id: `res-import-${Date.now()}-${idx}`,
            name: row['Name'] || row['name'],
            type: (row['Type'] || row['type'] || 'equipment').toLowerCase(),
            capacity: parseFloat(row['Capacity'] || row['capacity']) || 1,
            unit: row['Unit'] || row['unit'] || 'units',
            color: row['Color'] || row['color'] || `hsl(${(idx * 60) % 360}, 70%, 50%)`
          }));
        }
        
        // Parse WBS sheet
        if (workbook.SheetNames.includes('WBS Roll-up') || workbook.SheetNames.includes('WBS')) {
          const sheetName = workbook.SheetNames.includes('WBS Roll-up') ? 'WBS Roll-up' : 'WBS';
          const sheet = workbook.Sheets[sheetName];
          const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          
          // Filter to only WBS rows with code and name
          const wbsRows = rows.filter(row => {
            const code = row['Code'] || row['code'];
            const name = row['Name'] || row['name'];
            return code && name && code !== 'Code';
          });
          
          preview.wbs = wbsRows.map((row, idx) => ({
            id: `wbs-import-${Date.now()}-${idx}`,
            code: row['Code'] || row['code'],
            name: row['Name'] || row['name'],
            parentId: null, // Will need manual assignment after import
            color: row['Color'] || row['color'] || `hsl(${(idx * 45) % 360}, 70%, 50%)`,
            expanded: true
          }));
        }
        
        // Validate
        if (preview.activities.length === 0 && preview.resources.length === 0 && preview.wbs.length === 0) {
          setImportError('No valid data found in file. Please ensure your file has an "Activities" sheet with the required columns.');
          return;
        }
        
        setImportPreview(preview);
        setShowImportModal(true);
        
      } catch (err) {
        console.error('Import error:', err);
        setImportError(`Error parsing file: ${err.message}`);
      }
    };
    
    reader.readAsArrayBuffer(file);
    // Reset input so same file can be selected again
    event.target.value = '';
  };
  
  const applyImport = (options) => {
    if (!importPreview) return;
    
    const { replaceActivities, replaceResources, replaceWbs } = options;
    
    // Import activities
    if (importPreview.activities.length > 0) {
      if (replaceActivities) {
        setActivities(importPreview.activities);
        setActivityWbsAssignments({});
      } else {
        // Merge - add new activities with new IDs to avoid conflicts
        const maxId = Math.max(...activities.map(a => a.id), 0);
        const newActivities = importPreview.activities.map((a, idx) => ({
          ...a,
          id: maxId + idx + 1
        }));
        setActivities(prev => [...prev, ...newActivities]);
      }
    }
    
    // Import resources
    if (importPreview.resources.length > 0) {
      if (replaceResources) {
        setResources(importPreview.resources);
        setResourceAssignments({});
      } else {
        // Merge - check for duplicates by name
        const existingNames = new Set(resources.map(r => r.name.toLowerCase()));
        const newResources = importPreview.resources.filter(r => !existingNames.has(r.name.toLowerCase()));
        setResources(prev => [...prev, ...newResources]);
      }
    }
    
    // Import WBS
    if (importPreview.wbs.length > 0) {
      if (replaceWbs) {
        setWbsElements(importPreview.wbs);
        setActivityWbsAssignments({});
      } else {
        // Merge - check for duplicates by code
        const existingCodes = new Set(wbsElements.map(w => w.code.toLowerCase()));
        const newWbs = importPreview.wbs.filter(w => !existingCodes.has(w.code.toLowerCase()));
        setWbsElements(prev => [...prev, ...newWbs]);
      }
    }
    
    setShowImportModal(false);
    setImportPreview(null);
  };
  
  const downloadImportTemplate = () => {
    const wb = XLSX.utils.book_new();
    
    // Activities template with example
    const activitiesTemplate = [
      ['ID', 'Name', 'Type', 'Zone', 'Level', 'Start Date', 'Duration (days)', 'Plan Tonnes', 'Actual Tonnes', 
       'Grade (g/t)', 'Waste', 'Plan Footage (m)', 'Actual Footage (m)', 'Progress %', 'Crew', 'Equipment', 
       'Dependencies', 'Comment'],
      [1, 'Access Drive Level 1450', 'development', 'North', 1450, '2024-01-15', 30, 5000, 4800, 0, 'Yes', 120, 115, 75, 'Dev Team A', 'Jumbo 1', '', 'Example activity'],
      [2, 'Stope 1450-N1 Drilling', 'production', 'North', 1450, '2024-02-15', 14, 15000, 0, 8.5, 'No', 0, 0, 0, 'Drill Team 1', 'LHD 1', '1', 'Depends on ID 1'],
      [3, 'Stope 1450-N1 Mucking', 'production', 'North', 1450, '2024-03-01', 21, 15000, 0, 8.5, 'No', 0, 0, 0, 'Muck Crew', 'LHD 2', '1, 2', 'Multiple dependencies'],
    ];
    const wsActivities = XLSX.utils.aoa_to_sheet(activitiesTemplate);
    wsActivities['!cols'] = [
      { wch: 5 }, { wch: 30 }, { wch: 12 }, { wch: 8 }, { wch: 6 }, { wch: 12 }, { wch: 14 },
      { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 6 }, { wch: 14 }, { wch: 14 }, { wch: 10 },
      { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 30 }
    ];
    XLSX.utils.book_append_sheet(wb, wsActivities, 'Activities');
    
    // Resources template
    const resourcesTemplate = [
      ['ID', 'Name', 'Type', 'Capacity', 'Unit', 'Color'],
      ['', 'Jumbo 1', 'equipment', 1, 'units', '#3b82f6'],
      ['', 'LHD 1', 'equipment', 1, 'units', '#10b981'],
      ['', 'Dev Team A', 'crew', 8, 'persons', '#f59e0b'],
      ['', 'Drill Team 1', 'crew', 4, 'persons', '#8b5cf6'],
    ];
    const wsResources = XLSX.utils.aoa_to_sheet(resourcesTemplate);
    wsResources['!cols'] = [{ wch: 8 }, { wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsResources, 'Resources');
    
    // WBS template
    const wbsTemplate = [
      ['Code', 'Name', 'Parent', 'Color'],
      ['1.0', 'North Zone', '', '#f59e0b'],
      ['1.1', 'North Development', '1.0', '#3b82f6'],
      ['1.2', 'North Production', '1.0', '#10b981'],
      ['2.0', 'South Zone', '', '#8b5cf6'],
    ];
    const wsWbs = XLSX.utils.aoa_to_sheet(wbsTemplate);
    wsWbs['!cols'] = [{ wch: 8 }, { wch: 25 }, { wch: 8 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsWbs, 'WBS');
    
    // Format Instructions
    const instructions = [
      ['IMPORT FORMAT INSTRUCTIONS'],
      [''],
      ['ACTIVITIES SHEET (Required)'],
      ['Column', 'Required', 'Format', 'Description'],
      ['ID', 'No', 'Number', 'Unique identifier. Auto-generated if blank.'],
      ['Name', 'Yes', 'Text', 'Activity name/description'],
      ['Type', 'Yes', 'Text', 'Must be "development" or "production"'],
      ['Zone', 'Yes', 'Text', 'Mining zone (e.g., North, South, East, West)'],
      ['Level', 'No', 'Number', 'Mining level elevation (e.g., 1450)'],
      ['Start Date', 'Yes', 'Date', 'Format: YYYY-MM-DD (e.g., 2024-01-15)'],
      ['Duration (days)', 'Yes', 'Number', 'Work duration in days'],
      ['Plan Tonnes', 'No', 'Number', 'Planned tonnage'],
      ['Actual Tonnes', 'No', 'Number', 'Actual tonnage achieved'],
      ['Grade (g/t)', 'No', 'Number', 'Ore grade in grams per tonne'],
      ['Waste', 'No', 'Yes/No', 'Is this waste material?'],
      ['Plan Footage (m)', 'No', 'Number', 'Planned development meters'],
      ['Actual Footage (m)', 'No', 'Number', 'Actual development meters'],
      ['Progress %', 'No', 'Number', '0-100, completion percentage'],
      ['Crew', 'No', 'Text', 'Assigned crew name'],
      ['Equipment', 'No', 'Text', 'Assigned equipment name'],
      ['Dependencies', 'No', 'Text', 'Comma-separated IDs (e.g., "1, 2, 3")'],
      ['Comment', 'No', 'Text', 'Notes or comments'],
      [''],
      ['RESOURCES SHEET (Optional)'],
      ['Column', 'Required', 'Format', 'Description'],
      ['Name', 'Yes', 'Text', 'Resource name'],
      ['Type', 'Yes', 'Text', 'Must be "equipment", "crew", or "material"'],
      ['Capacity', 'Yes', 'Number', 'Available capacity'],
      ['Unit', 'No', 'Text', 'Unit of measurement (e.g., units, persons)'],
      ['Color', 'No', 'Text', 'Hex color code (e.g., #3b82f6)'],
      [''],
      ['WBS SHEET (Optional)'],
      ['Column', 'Required', 'Format', 'Description'],
      ['Code', 'Yes', 'Text', 'WBS code (e.g., 1.0, 1.1, 2.0)'],
      ['Name', 'Yes', 'Text', 'WBS element name'],
      ['Parent', 'No', 'Text', 'Parent WBS code for hierarchy'],
      ['Color', 'No', 'Text', 'Hex color code'],
      [''],
      ['NOTES'],
      ['- Date format must be YYYY-MM-DD'],
      ['- Dependencies reference activity IDs, separated by commas'],
      ['- Type must be exactly "development" or "production" (lowercase)'],
      ['- Progress must be between 0 and 100'],
      ['- Blank numeric fields default to 0'],
    ];
    const wsInstructions = XLSX.utils.aoa_to_sheet(instructions);
    wsInstructions['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 15 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, wsInstructions, 'Instructions');
    
    XLSX.writeFile(wb, 'mining-scheduler-import-template.xlsx');
  };

  // Inline editing handlers
  const startEditing = (activityId, field, currentValue) => {
    setEditingCell({ id: activityId, field });
    setEditValue(currentValue?.toString() || '');
  };

  const cancelEditing = () => {
    setEditingCell(null);
    setEditValue('');
  };

  const saveEdit = () => {
    if (!editingCell) return;
    
    const { id, field } = editingCell;
    let newValue = editValue;
    
    // Parse value based on field type
    if (['duration', 'tonnes', 'level', 'progress'].includes(field)) {
      newValue = parseInt(editValue) || 0;
    } else if (field === 'grade') {
      newValue = parseFloat(editValue) || 0;
    } else if (field === 'waste') {
      newValue = editValue === 'waste' || editValue === 'true';
    }
    
    setActivities(prev => prev.map(a => 
      a.id === id ? { ...a, [field]: newValue } : a
    ));
    
    // Sync resource assignments when crew or equipment changes
    if (field === 'crew' || field === 'equipment') {
      const resourceType = field === 'crew' ? 'crew' : 'equipment';
      const resource = resources.find(r => r.name === newValue && r.type === resourceType);
      
      if (resource) {
        // Add or update resource assignment
        setResourceAssignments(prev => {
          const current = prev[id] || [];
          // Remove any existing assignment for this resource type
          const filtered = current.filter(a => {
            const r = resources.find(res => res.id === a.resourceId);
            return r?.type !== resourceType;
          });
          // Add the new assignment
          return {
            ...prev,
            [id]: [...filtered, { resourceId: resource.id, quantity: 1 }]
          };
        });
      } else if (!newValue || newValue === '-') {
        // Remove resource assignment for this type if cleared
        setResourceAssignments(prev => {
          const current = prev[id] || [];
          const filtered = current.filter(a => {
            const r = resources.find(res => res.id === a.resourceId);
            return r?.type !== resourceType;
          });
          return {
            ...prev,
            [id]: filtered
          };
        });
      }
    }
    
    setEditingCell(null);
    setEditValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEditing();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      saveEdit();
      // Move to next editable field
      const fields = ['name', 'type', 'zone', 'level', 'startDate', 'duration', 'tonnes', 'grade', 'progress'];
      const currentIndex = fields.indexOf(editingCell?.field);
      const nextField = fields[(currentIndex + 1) % fields.length];
      const activity = activities.find(a => a.id === editingCell?.id);
      if (activity) {
        setTimeout(() => startEditing(editingCell.id, nextField, activity[nextField]), 50);
      }
    }
  };

  // Add new blank row for inline editing
  const addBlankRow = () => {
    const newId = Math.max(...activities.map(a => a.id), 0) + 1;
    const newActivity = {
      id: newId,
      name: 'New Activity',
      type: 'development',
      zone: 'North',
      level: 1400,
      startDate: formatDate(new Date()),
      duration: 14,
      tonnes: 0,
      grade: 0,
      waste: false,
      progress: 0,
      dependencies: [],
      crew: '',
      equipment: '',
      breaks: [],
      footage: 0,
      actualTonnes: 0,
      actualFootage: 0,
      comment: ''
    };
    setActivities([...activities, newActivity]);
    // Start editing the name field of the new row
    setTimeout(() => startEditing(newId, 'name', 'New Activity'), 100);
  };

  // Editable cell component
  const EditableCell = ({ activity, field, value, type = 'text', options = null }) => {
    const isEditing = editingCell?.id === activity.id && editingCell?.field === field;
    
    if (isEditing) {
      if (options) {
        return (
          <select
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={handleKeyDown}
            autoFocus
            className="inline-edit-select"
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        );
      }
      return (
        <input
          type={type}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={saveEdit}
          onKeyDown={handleKeyDown}
          autoFocus
          className="inline-edit-input"
        />
      );
    }
    
    return (
      <span 
        className="editable-cell"
        onClick={() => startEditing(activity.id, field, value)}
        title="Click to edit"
      >
        {value}
      </span>
    );
  };

  // Gantt drag handlers
  const handleGanttMouseDown = (e, activity) => {
    if (isLinkMode) {
      // In link mode, clicking starts or completes a link
      if (linkingFrom === null) {
        setLinkingFrom(activity.id);
      } else if (linkingFrom !== activity.id) {
        // Create dependency link
        createDependencyLink(linkingFrom, activity.id);
        setLinkingFrom(null);
      } else {
        setLinkingFrom(null);
      }
      return;
    }
    
    e.preventDefault();
    setDraggingActivity(activity.id);
    setDragStartX(e.clientX);
    setDragOriginalStart(activity.startDate);
  };

  const handleGanttMouseMove = useCallback((e) => {
    if (!draggingActivity || !dragOriginalStart) return;
    
    const scaleFactor = ganttScale === 'week' ? 10 : ganttScale === 'month' ? 3 : 1;
    const deltaX = e.clientX - dragStartX;
    const deltaDays = Math.round(deltaX / scaleFactor);
    
    if (deltaDays === 0) return;
    
    const originalDate = parseDate(dragOriginalStart);
    const newDate = addDays(originalDate, deltaDays);
    const newDateStr = formatDate(newDate);
    
    // Update the activity and cascade to dependents
    setActivities(prev => {
      const updated = prev.map(a => 
        a.id === draggingActivity ? { ...a, startDate: newDateStr } : a
      );
      return updated;
    });
  }, [draggingActivity, dragStartX, dragOriginalStart, ganttScale]);

  const handleGanttMouseUp = useCallback(() => {
    if (draggingActivity && dragOriginalStart) {
      // Cascade changes to dependent activities
      cascadeDependencies(draggingActivity);
    }
    setDraggingActivity(null);
    setDragStartX(0);
    setDragOriginalStart(null);
  }, [draggingActivity, dragOriginalStart]);

  // Cascade dependency updates
  const cascadeDependencies = (changedActivityId) => {
    setActivities(prev => {
      const activityMap = new Map(prev.map(a => [a.id, { ...a }]));
      const changedActivity = activityMap.get(changedActivityId);
      if (!changedActivity) return prev;
      
      // Find all activities that depend on this one (directly or indirectly)
      const updateDependents = (actId) => {
        const activity = activityMap.get(actId);
        if (!activity) return;
        
        const actEndDate = addDays(parseDate(activity.startDate), activity.duration);
        
        // Find activities that have this activity as a dependency
        prev.forEach(a => {
          if (a.dependencies.includes(actId)) {
            const dependent = activityMap.get(a.id);
            if (dependent) {
              // Calculate earliest start based on all dependencies
              let earliestStart = new Date(0);
              dependent.dependencies.forEach(depId => {
                const dep = activityMap.get(depId);
                if (dep) {
                  const depEnd = addDays(parseDate(dep.startDate), dep.duration);
                  if (depEnd > earliestStart) {
                    earliestStart = depEnd;
                  }
                }
              });
              
              // Only update if the dependent would start before its dependencies finish
              const currentStart = parseDate(dependent.startDate);
              if (currentStart < earliestStart) {
                dependent.startDate = formatDate(earliestStart);
                activityMap.set(a.id, dependent);
                // Recursively update dependents of this activity
                updateDependents(a.id);
              }
            }
          }
        });
      };
      
      updateDependents(changedActivityId);
      
      return [...activityMap.values()];
    });
  };

  // Create dependency link between activities
  const createDependencyLink = (fromId, toId) => {
    // Prevent circular dependencies
    const wouldCreateCycle = (from, to, visited = new Set()) => {
      if (visited.has(to)) return false;
      visited.add(to);
      const toActivity = activities.find(a => a.id === to);
      if (!toActivity) return false;
      if (toActivity.dependencies.includes(from)) return true;
      return toActivity.dependencies.some(depId => wouldCreateCycle(from, depId, visited));
    };
    
    if (wouldCreateCycle(toId, fromId)) {
      alert('Cannot create circular dependency!');
      return;
    }
    
    setActivities(prev => {
      const updated = prev.map(a => {
        if (a.id === toId && !a.dependencies.includes(fromId)) {
          return { ...a, dependencies: [...a.dependencies, fromId] };
        }
        return a;
      });
      return updated;
    });
    
    // Cascade the new dependency
    setTimeout(() => cascadeDependencies(fromId), 50);
  };

  // Remove dependency link
  const removeDependencyLink = (fromId, toId) => {
    console.log('Removing dependency:', fromId, '->', toId);
    setActivities(prev => {
      const updated = prev.map(a => {
        if (a.id === toId) {
          return { ...a, dependencies: a.dependencies.filter(d => d !== fromId) };
        }
        return a;
      });
      console.log('Updated activities:', updated);
      return updated;
    });
  };

  // Break/Split management functions
  const openBreakModal = (activityId) => {
    const activity = activities.find(a => a.id === activityId);
    if (activity) {
      setBreakActivityId(activityId);
      setBreakForm({ startDay: Math.floor(activity.duration / 2), duration: 1, reason: '' });
      setBreakModalOpen(true);
    }
  };

  const addBreakToActivity = () => {
    if (!breakActivityId) return;
    
    const activity = activities.find(a => a.id === breakActivityId);
    if (!activity) return;
    
    // Validate break
    if (breakForm.startDay < 1 || breakForm.startDay >= activity.duration) {
      alert('Break start day must be within the activity duration');
      return;
    }
    if (breakForm.duration < 1) {
      alert('Break duration must be at least 1 day');
      return;
    }
    
    const newBreak = {
      id: Date.now(),
      startDay: parseInt(breakForm.startDay),
      duration: parseInt(breakForm.duration),
      reason: breakForm.reason || 'Scheduled Break'
    };
    
    setActivities(prev => prev.map(a => {
      if (a.id === breakActivityId) {
        const breaks = [...(a.breaks || []), newBreak].sort((x, y) => x.startDay - y.startDay);
        return { ...a, breaks };
      }
      return a;
    }));
    
    setBreakModalOpen(false);
    setBreakActivityId(null);
    setBreakForm({ startDay: 1, duration: 1, reason: '' });
  };

  const removeBreakFromActivity = (activityId, breakId) => {
    setActivities(prev => prev.map(a => {
      if (a.id === activityId) {
        return { ...a, breaks: (a.breaks || []).filter(b => b.id !== breakId) };
      }
      return a;
    }));
  };

  // Get activity segments (split by breaks)
  const getActivitySegments = (activity, scaleFactor) => {
    const breaks = [...(activity.breaks || [])].sort((a, b) => a.startDay - b.startDay);
    
    if (breaks.length === 0) {
      return [{
        type: 'work',
        startDay: 0,
        duration: activity.duration,
        left: 0,
        width: activity.duration * scaleFactor
      }];
    }
    
    const segments = [];
    let currentDay = 0;
    let calendarOffset = 0;
    
    breaks.forEach((brk, idx) => {
      // Work segment before this break
      if (brk.startDay > currentDay) {
        const workDuration = brk.startDay - currentDay;
        segments.push({
          type: 'work',
          startDay: currentDay,
          duration: workDuration,
          left: calendarOffset * scaleFactor,
          width: workDuration * scaleFactor
        });
        calendarOffset += workDuration;
      }
      
      // Break segment
      segments.push({
        type: 'break',
        startDay: brk.startDay,
        duration: brk.duration,
        left: calendarOffset * scaleFactor,
        width: brk.duration * scaleFactor,
        reason: brk.reason,
        breakId: brk.id
      });
      calendarOffset += brk.duration;
      currentDay = brk.startDay;
    });
    
    // Final work segment after last break
    const remainingWork = activity.duration - currentDay;
    if (remainingWork > 0) {
      segments.push({
        type: 'work',
        startDay: currentDay,
        duration: remainingWork,
        left: calendarOffset * scaleFactor,
        width: remainingWork * scaleFactor
      });
    }
    
    return segments;
  };

  // Calculate dependency lines for SVG
  const getDependencyLines = useMemo(() => {
    const lines = [];
    const scaleFactor = ganttScale === 'week' ? 10 : ganttScale === 'month' ? 3 : 1;
    const projectStart = parseDate('2024-01-01');
    
    filteredActivities.forEach((activity, toIndex) => {
      activity.dependencies.forEach(depId => {
        const fromActivity = activities.find(a => a.id === depId);
        if (!fromActivity) return;
        
        const fromIndex = filteredActivities.findIndex(a => a.id === depId);
        if (fromIndex === -1) return;
        
        const fromStart = parseDate(fromActivity.startDate);
        const fromDaysFromStart = daysBetween(projectStart, fromStart);
        const fromLeft = fromDaysFromStart * scaleFactor;
        const fromWidth = fromActivity.duration * scaleFactor;
        const fromX = 280 + fromLeft + fromWidth;
        const fromY = fromIndex * 48 + 20; // Adjusted for row height
        
        const toStart = parseDate(activity.startDate);
        const toDaysFromStart = daysBetween(projectStart, toStart);
        const toLeft = toDaysFromStart * scaleFactor;
        const toX = 280 + toLeft;
        const toY = toIndex * 48 + 20; // Adjusted for row height
        
        lines.push({
          id: `${depId}-${activity.id}`,
          fromId: depId,
          toId: activity.id,
          fromX,
          fromY,
          toX,
          toY
        });
      });
    });
    
    return lines;
  }, [filteredActivities, activities, ganttScale]);

  // Effect to handle mouse events for dragging
  React.useEffect(() => {
    if (draggingActivity) {
      window.addEventListener('mousemove', handleGanttMouseMove);
      window.addEventListener('mouseup', handleGanttMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleGanttMouseMove);
        window.removeEventListener('mouseup', handleGanttMouseUp);
      };
    }
  }, [draggingActivity, handleGanttMouseMove, handleGanttMouseUp]);

  // Effect to handle escape key for link mode
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsLinkMode(false);
        setLinkingFrom(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (actionsTimeoutRef.current) {
        clearTimeout(actionsTimeoutRef.current);
      }
    };
  }, []);

  // Monte Carlo handlers
  const runSimulation = useCallback(() => {
    setMcRunning(true);
    // Use setTimeout to allow UI to update
    setTimeout(() => {
      const results = runMonteCarloSimulation(mcParams, mcIterations);
      setMcResults(results);
      setMcRunning(false);
    }, 100);
  }, [mcParams, mcIterations]);

  const updateMcParam = (paramKey, field, value) => {
    setMcParams(prev => ({
      ...prev,
      [paramKey]: {
        ...prev[paramKey],
        [field]: value
      }
    }));
  };

  // Monte Carlo statistics
  const mcStats = useMemo(() => {
    if (!mcResults || mcResults.length === 0) return null;
    
    try {
      const nsrValues = mcResults.map(r => r.nsr).filter(v => v !== undefined && !isNaN(v));
      const npvValues = mcResults.map(r => r.npv).filter(v => v !== undefined && !isNaN(v));
      const nsrPerTonneValues = mcResults.map(r => r.nsrPerTonne).filter(v => v !== undefined && !isNaN(v));
      const marginValues = mcResults.map(r => r.operatingMargin).filter(v => v !== undefined && !isNaN(v));
      
      if (npvValues.length === 0 || nsrValues.length === 0) return null;
      
      return {
        nsr: calculateStats(nsrValues),
        npv: calculateStats(npvValues),
        nsrPerTonne: calculateStats(nsrPerTonneValues),
        operatingMargin: calculateStats(marginValues),
        histogram: createHistogram(npvValues, 40),
        nsrHistogram: createHistogram(nsrValues, 40),
        probabilityOfProfit: (nsrValues.filter(v => v > 0).length / nsrValues.length) * 100
      };
    } catch (error) {
      console.error('Error calculating MC stats:', error);
      return null;
    }
  }, [mcResults]);

  // Sensitivity analysis
  const sensitivityData = useMemo(() => {
    if (!mcResults || mcResults.length === 0) return [];
    
    try {
      const params = ['tonnes', 'grade', 'recovery', 'metalPrice', 'miningCost', 'processingCost', 'tcRc'];
      const npvValues = mcResults.map(r => r.npv).filter(v => v !== undefined && !isNaN(v));
      
      if (npvValues.length === 0) return [];
      
      const npvMean = npvValues.reduce((a, b) => a + b, 0) / npvValues.length;
      
      return params.map(param => {
        const paramValues = mcResults.map(r => r[param]).filter(v => v !== undefined && !isNaN(v));
        if (paramValues.length === 0) return { param, label: param, correlation: 0, impact: 0 };
        
        const paramMean = paramValues.reduce((a, b) => a + b, 0) / paramValues.length;
        
        // Calculate correlation coefficient
        let sumXY = 0, sumX2 = 0, sumY2 = 0;
        for (let i = 0; i < Math.min(mcResults.length, paramValues.length, npvValues.length); i++) {
          const x = (mcResults[i][param] || 0) - paramMean;
          const y = (mcResults[i].npv || 0) - npvMean;
          sumXY += x * y;
          sumX2 += x * x;
          sumY2 += y * y;
        }
        
        const denominator = Math.sqrt(sumX2 * sumY2);
        const correlation = denominator !== 0 ? sumXY / denominator : 0;
        
        return {
          param,
          label: mcParams[param]?.label || param,
          correlation: isNaN(correlation) ? 0 : correlation,
          impact: Math.abs(isNaN(correlation) ? 0 : correlation) * 100
        };
      }).sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
    } catch (error) {
      console.error('Error calculating sensitivity:', error);
      return [];
    }
  }, [mcResults, mcParams]);

  // Cumulative probability data
  const cumulativeData = useMemo(() => {
    if (!mcResults || mcResults.length === 0) return [];
    try {
      const validResults = mcResults.filter(r => r.npv !== undefined && !isNaN(r.npv));
      if (validResults.length === 0) return [];
      const sorted = [...validResults].sort((a, b) => a.npv - b.npv);
      return sorted.map((r, i) => ({
        npv: r.npv / 1000000,
        probability: ((i + 1) / sorted.length) * 100
      })).filter((_, i) => i % Math.max(1, Math.floor(sorted.length / 100)) === 0 || i === sorted.length - 1);
    } catch (error) {
      console.error('Error calculating cumulative data:', error);
      return [];
    }
  }, [mcResults]);

  // Navigation items
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity, tooltip: 'Overview of project status, production charts, and resource utilization' },
    { id: 'schedule', label: 'Schedule', icon: Calendar, tooltip: 'Interactive Gantt chart - drag to reschedule, link dependencies, track baselines' },
    { id: 'activities', label: 'Activities', icon: Layers, tooltip: 'Manage all activities - add, edit, filter, and track progress' },
    { id: 'resources', label: 'Resources', icon: Truck, tooltip: 'Equipment and crew management - capacity planning and conflict detection' },
    { id: 'scurves', label: 'S-Curves', icon: TrendingUp, tooltip: 'Cumulative progress tracking - compare planned vs actual performance' },
    { id: 'analysis', label: 'Critical Path', icon: Zap, tooltip: 'Critical path analysis - identify activities that impact project end date' },
    { id: 'tonnage', label: 'Tonnage & Grade', icon: Database, tooltip: 'Production metrics - tonnage, grade, and metal content analysis' },
    { id: 'montecarlo', label: 'Monte Carlo', icon: Shuffle, tooltip: 'Risk analysis - probabilistic schedule simulation' },
  ];

  const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#ec4899'];

  return (
    <div className="app-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        .app-container {
          font-family: 'Inter', -apple-system, sans-serif;
          background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%);
          min-height: 100vh;
          color: #e0e0e0;
          display: flex;
        }
        
        /* Sidebar */
        .sidebar {
          width: 260px;
          background: rgba(15, 15, 25, 0.95);
          border-right: 1px solid rgba(245, 158, 11, 0.2);
          padding: 0;
          display: flex;
          flex-direction: column;
          backdrop-filter: blur(20px);
          transition: all 0.3s ease;
          position: relative;
          z-index: 100;
        }
        
        .sidebar.collapsed { width: 70px; }
        .sidebar.collapsed .nav-label, 
        .sidebar.collapsed .logo-text,
        .sidebar.collapsed .sidebar-footer { display: none; }
        
        .sidebar-header {
          padding: 24px 20px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.15);
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .logo-icon {
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        
        .logo-text {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 700;
          font-size: 14px;
          color: #f59e0b;
          letter-spacing: 1px;
        }
        
        .logo-subtitle {
          font-size: 10px;
          color: #666;
          letter-spacing: 2px;
          text-transform: uppercase;
        }
        
        .nav-section {
          padding: 20px 12px;
          flex: 1;
        }
        
        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s ease;
          margin-bottom: 4px;
          color: #888;
          font-size: 14px;
          font-weight: 500;
        }
        
        .nav-item:hover {
          background: rgba(245, 158, 11, 0.1);
          color: #f59e0b;
        }
        
        .nav-item.active {
          background: linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(217, 119, 6, 0.1) 100%);
          color: #f59e0b;
          box-shadow: 0 0 20px rgba(245, 158, 11, 0.1);
        }
        
        .sidebar-footer {
          padding: 20px;
          border-top: 1px solid rgba(245, 158, 11, 0.1);
          font-size: 11px;
          color: #555;
          text-align: center;
        }
        
        /* Main Content */
        .main-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        
        .header {
          padding: 20px 32px;
          background: rgba(15, 15, 25, 0.8);
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
          backdrop-filter: blur(10px);
        }
        
        .header-left {
          display: flex;
          align-items: center;
          gap: 20px;
        }
        
        .menu-toggle {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          padding: 8px;
          border-radius: 8px;
          transition: all 0.2s;
        }
        
        .menu-toggle:hover { background: rgba(245, 158, 11, 0.1); color: #f59e0b; }
        
        .page-title {
          font-family: 'JetBrains Mono', monospace;
          font-size: 24px;
          font-weight: 600;
          color: #fff;
        }
        
        .header-actions {
          display: flex;
          gap: 12px;
          align-items: center;
        }
        
        .search-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 10px;
          padding: 10px 16px;
          width: 280px;
        }
        
        .search-box input {
          background: none;
          border: none;
          color: #fff;
          font-size: 14px;
          width: 100%;
          outline: none;
        }
        
        .search-box input::placeholder { color: #666; }
        
        .btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
        }
        
        .btn-primary {
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
          color: #000;
          box-shadow: 0 4px 15px rgba(245, 158, 11, 0.3);
        }
        
        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(245, 158, 11, 0.4);
        }
        
        .btn-secondary {
          background: rgba(30, 30, 45, 0.8);
          color: #e0e0e0;
          border: 1px solid rgba(245, 158, 11, 0.3);
        }
        
        .btn-secondary:hover {
          background: rgba(245, 158, 11, 0.1);
          border-color: #f59e0b;
        }
        
        /* Content Area */
        .content-area {
          flex: 1;
          padding: 24px 32px;
          overflow-y: auto;
        }
        
        /* Dashboard Grid */
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 24px;
        }
        
        /* New Dashboard Styles */
        .dashboard-section {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.95) 0%, rgba(30, 30, 50, 0.9) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 20px;
        }
        
        .dashboard-section.half {
          flex: 1;
        }
        
        .dashboard-row {
          display: flex;
          gap: 20px;
          margin-bottom: 20px;
        }
        
        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .section-title {
          font-size: 14px;
          font-weight: 600;
          color: #f59e0b;
        }
        
        .section-count {
          background: rgba(245, 158, 11, 0.15);
          color: #f59e0b;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
        }
        
        /* KPI Grid */
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        
        .kpi-card {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 12px;
          padding: 16px;
          text-align: center;
          position: relative;
        }
        
        .kpi-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .kpi-label {
          font-size: 11px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .kpi-icon {
          color: #f59e0b;
        }
        
        .kpi-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 32px;
          font-weight: 700;
          color: #fff;
          margin-bottom: 8px;
        }
        
        .kpi-indicator {
          display: inline-block;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 500;
          margin-bottom: 8px;
        }
        
        .kpi-subtext {
          font-size: 11px;
          color: #666;
        }
        
        .kpi-progress-ring {
          position: absolute;
          top: 12px;
          right: 12px;
          width: 40px;
          height: 40px;
        }
        
        .kpi-progress-ring svg {
          transform: rotate(-90deg);
        }
        
        /* Metrics Grid */
        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        
        .metric-item {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 8px;
          padding: 12px;
          text-align: center;
        }
        
        .metric-label {
          font-size: 10px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 6px;
        }
        
        .metric-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 18px;
          font-weight: 600;
          color: #fff;
        }
        
        /* Zone Grid */
        .zone-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        
        .zone-card {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 10px;
          padding: 14px;
          border-left: 3px solid #666;
        }
        
        .zone-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }
        
        .zone-name {
          font-size: 13px;
          font-weight: 600;
          color: #fff;
        }
        
        .zone-progress {
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
          font-weight: 700;
        }
        
        .zone-progress-bar {
          height: 4px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 2px;
          margin-bottom: 12px;
          overflow: hidden;
        }
        
        .zone-progress-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 0.3s ease;
        }
        
        .zone-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
        }
        
        .zone-stat {
          text-align: center;
        }
        
        .zone-stat-value {
          display: block;
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
          font-weight: 600;
          color: #fff;
        }
        
        .zone-stat-label {
          font-size: 9px;
          color: #666;
          text-transform: uppercase;
        }
        
        /* Activity List */
        .activity-list {
          max-height: 260px;
          overflow-y: auto;
        }
        
        .activity-row {
          display: flex;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.03);
          gap: 12px;
        }
        
        .activity-row:last-child {
          border-bottom: none;
        }
        
        .activity-color {
          width: 4px;
          height: 32px;
          border-radius: 2px;
          flex-shrink: 0;
        }
        
        .activity-info {
          flex: 1;
          min-width: 0;
        }
        
        .activity-name {
          font-size: 13px;
          font-weight: 500;
          color: #fff;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .activity-meta {
          font-size: 11px;
          color: #666;
          margin-top: 2px;
        }
        
        .activity-progress-container {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 100px;
        }
        
        .activity-progress-bar {
          flex: 1;
          height: 4px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 2px;
          overflow: hidden;
        }
        
        .activity-progress-fill {
          height: 100%;
          background: #f59e0b;
          border-radius: 2px;
        }
        
        .activity-progress-text {
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
          font-weight: 600;
          color: #f59e0b;
          min-width: 36px;
          text-align: right;
        }
        
        .activity-date {
          text-align: right;
          min-width: 80px;
        }
        
        .date-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          color: #fff;
        }
        
        .date-label {
          font-size: 9px;
          color: #666;
        }
        
        .empty-state {
          text-align: center;
          padding: 24px;
          color: #666;
          font-size: 12px;
        }
        
        /* Resource Grid */
        .resource-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        
        .resource-card {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 8px;
          padding: 12px;
        }
        
        .resource-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
        }
        
        .resource-color {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }
        
        .resource-name {
          font-size: 12px;
          font-weight: 500;
          color: #fff;
          flex: 1;
        }
        
        .resource-conflict {
          font-size: 12px;
        }
        
        .resource-bar {
          height: 6px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 3px;
          margin-bottom: 8px;
          overflow: hidden;
        }
        
        .resource-bar-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s ease;
        }
        
        .resource-stats {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #888;
        }
        
        /* Exclusion Constraints Styles */
        .exclusion-panel {
          background: rgba(20, 20, 35, 0.95);
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: 10px;
          margin-bottom: 16px;
          overflow: hidden;
        }
        
        .exclusion-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: rgba(239, 68, 68, 0.1);
          border-bottom: 1px solid rgba(239, 68, 68, 0.1);
        }
        
        .exclusion-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 14px;
          color: #ef4444;
        }
        
        .exclusion-list {
          max-height: 250px;
          overflow-y: auto;
        }
        
        .exclusion-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.03);
          transition: background 0.2s;
        }
        
        .exclusion-item:hover {
          background: rgba(239, 68, 68, 0.05);
        }
        
        .exclusion-item.violated {
          background: rgba(239, 68, 68, 0.1);
          border-left: 3px solid #ef4444;
        }
        
        .exclusion-item.warning {
          background: rgba(245, 158, 11, 0.1);
          border-left: 3px solid #f59e0b;
        }
        
        .exclusion-activities {
          flex: 1;
        }
        
        .exclusion-pair {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
        }
        
        .exclusion-activity-name {
          font-size: 12px;
          color: #fff;
          background: rgba(0, 0, 0, 0.2);
          padding: 4px 8px;
          border-radius: 4px;
          max-width: 200px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .exclusion-separator {
          color: #ef4444;
          font-size: 16px;
        }
        
        .exclusion-reason {
          font-size: 11px;
          color: #888;
        }
        
        .exclusion-gap {
          font-size: 11px;
          color: #f59e0b;
          background: rgba(245, 158, 11, 0.1);
          padding: 2px 6px;
          border-radius: 4px;
          margin-left: 8px;
        }
        
        .exclusion-status {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .exclusion-badge {
          font-size: 10px;
          padding: 4px 8px;
          border-radius: 4px;
          font-weight: 500;
        }
        
        .exclusion-badge.ok {
          background: rgba(16, 185, 129, 0.2);
          color: #10b981;
        }
        
        .exclusion-badge.violated {
          background: rgba(239, 68, 68, 0.2);
          color: #ef4444;
        }
        
        .exclusion-badge.warning {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .exclusion-actions {
          display: flex;
          gap: 4px;
        }
        
        .gantt-bar.exclusion-violation {
          box-shadow: 0 0 0 2px #ef4444, 0 0 8px rgba(239, 68, 68, 0.5);
        }
        
        .gantt-bar.exclusion-warning {
          box-shadow: 0 0 0 2px #f59e0b, 0 0 8px rgba(245, 158, 11, 0.5);
        }
        
        .stat-card {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 24px;
          position: relative;
          overflow: hidden;
        }
        
        .stat-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #f59e0b, #d97706);
        }
        
        .stat-card.blue::before { background: linear-gradient(90deg, #3b82f6, #2563eb); }
        .stat-card.green::before { background: linear-gradient(90deg, #10b981, #059669); }
        .stat-card.purple::before { background: linear-gradient(90deg, #8b5cf6, #7c3aed); }
        
        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
        }
        
        .stat-icon.amber { background: rgba(245, 158, 11, 0.2); color: #f59e0b; }
        .stat-icon.blue { background: rgba(59, 130, 246, 0.2); color: #3b82f6; }
        .stat-icon.green { background: rgba(16, 185, 129, 0.2); color: #10b981; }
        .stat-icon.purple { background: rgba(139, 92, 246, 0.2); color: #8b5cf6; }
        
        .stat-label {
          font-size: 12px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }
        
        .stat-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 28px;
          font-weight: 700;
          color: #fff;
        }
        
        .stat-unit {
          font-size: 14px;
          color: #666;
          margin-left: 4px;
        }
        
        /* Charts Section */
        .charts-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 20px;
          margin-bottom: 24px;
        }
        
        .chart-card {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 24px;
        }
        
        .chart-title {
          font-family: 'JetBrains Mono', monospace;
          font-size: 16px;
          font-weight: 600;
          color: #fff;
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        
        /* Gantt Chart */
        .gantt-container {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          overflow: hidden;
        }
        
        .gantt-header {
          padding: 20px 24px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .gantt-controls {
          display: flex;
          gap: 10px;
        }
        
        .scale-btn {
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          color: #888;
          transition: all 0.2s;
        }
        
        .scale-btn.active {
          background: rgba(245, 158, 11, 0.2);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .gantt-body {
          overflow-x: auto;
          overflow-y: auto;
          max-height: calc(100vh - 300px);
          position: relative;
        }
        
        .gantt-row {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
          min-height: 40px;
          position: relative;
        }
        
        .gantt-label {
          width: 280px;
          flex-shrink: 0;
          font-size: 13px;
          color: #ccc;
          padding-right: 20px;
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(15, 15, 25, 0.5);
          padding-left: 16px;
          height: 40px;
          border-right: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .gantt-label-text {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .gantt-timeline {
          flex: 1;
          position: relative;
          height: 36px;
          background: rgba(30, 30, 45, 0.4);
          border-radius: 6px;
          min-width: 800px;
        }
        
        .gantt-bar {
          position: absolute;
          height: 28px;
          top: 4px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          padding: 0 10px;
          font-size: 11px;
          font-weight: 600;
          color: #000;
          cursor: pointer;
          transition: all 0.2s;
          overflow: hidden;
          white-space: nowrap;
        }
        
        .gantt-bar:hover {
          transform: scaleY(1.1);
          box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        }
        
        .gantt-bar.development { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .gantt-bar.production { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .gantt-bar.critical { box-shadow: 0 0 0 2px #ef4444, 0 0 15px rgba(239, 68, 68, 0.5); }
        
        .gantt-bar.dragging {
          opacity: 0.8;
          cursor: grabbing !important;
          box-shadow: 0 8px 25px rgba(0,0,0,0.4);
          transform: scaleY(1.15);
          z-index: 100;
        }
        
        .gantt-bar.link-source {
          box-shadow: 0 0 0 3px #10b981, 0 0 20px rgba(16, 185, 129, 0.5);
        }
        
        .gantt-bar.link-target:hover {
          box-shadow: 0 0 0 3px #3b82f6, 0 0 20px rgba(59, 130, 246, 0.5);
        }
        
        .gantt-bar-progress {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          background: rgba(0,0,0,0.2);
          border-radius: 6px 0 0 6px;
        }
        
        .gantt-bar-handle {
          position: absolute;
          right: -6px;
          top: 50%;
          transform: translateY(-50%);
          width: 12px;
          height: 12px;
          background: #fff;
          border: 2px solid #f59e0b;
          border-radius: 50%;
          cursor: pointer;
          opacity: 0;
          transition: opacity 0.2s;
          z-index: 10;
        }
        
        .gantt-bar:hover .gantt-bar-handle {
          opacity: 1;
        }
        
        .gantt-bar-handle:hover {
          transform: translateY(-50%) scale(1.3);
          background: #f59e0b;
        }
        
        .gantt-dependencies {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          overflow: visible;
        }
        
        .dependency-line {
          stroke: rgba(245, 158, 11, 0.6);
          stroke-width: 2;
          fill: none;
          transition: all 0.2s ease;
        }
        
        .dependency-group:hover .dependency-line {
          stroke: #ef4444;
          stroke-width: 3;
          filter: drop-shadow(0 0 4px rgba(239, 68, 68, 0.5));
        }
        
        .dependency-group:hover .dependency-arrow {
          fill: #ef4444;
        }
        
        .dependency-arrow {
          fill: rgba(245, 158, 11, 0.8);
          stroke: none;
          transition: all 0.2s ease;
        }
        
        .dependency-delete-btn {
          opacity: 0;
          transition: opacity 0.2s ease;
        }
        
        .dependency-group:hover .dependency-delete-btn {
          opacity: 1;
        }
        
        /* Activity Break/Split Styles */
        .gantt-bar-container {
          position: absolute;
          height: 28px;
          top: 4px;
          display: flex;
          align-items: center;
        }
        
        .gantt-bar-segment {
          height: 28px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 600;
          color: #000;
          position: absolute;
          top: 0;
          transition: all 0.2s;
          overflow: hidden;
        }
        
        .gantt-bar-segment.work {
          cursor: grab;
        }
        
        .gantt-bar-segment.work.development {
          background: linear-gradient(135deg, #3b82f6, #2563eb);
        }
        
        .gantt-bar-segment.work.production {
          background: linear-gradient(135deg, #f59e0b, #d97706);
        }
        
        .gantt-bar-segment.work.critical {
          box-shadow: 0 0 0 2px #ef4444, 0 0 15px rgba(239, 68, 68, 0.5);
        }
        
        .gantt-bar-segment.work:hover {
          transform: scaleY(1.1);
          box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        }
        
        .gantt-bar-segment.break {
          background: repeating-linear-gradient(
            45deg,
            rgba(100, 100, 120, 0.3),
            rgba(100, 100, 120, 0.3) 4px,
            rgba(60, 60, 80, 0.3) 4px,
            rgba(60, 60, 80, 0.3) 8px
          );
          border: 2px dashed rgba(150, 150, 170, 0.5);
          cursor: pointer;
        }
        
        .gantt-bar-segment.break:hover {
          background: repeating-linear-gradient(
            45deg,
            rgba(239, 68, 68, 0.2),
            rgba(239, 68, 68, 0.2) 4px,
            rgba(180, 50, 50, 0.2) 4px,
            rgba(180, 50, 50, 0.2) 8px
          );
          border-color: #ef4444;
        }
        
        .break-label {
          font-size: 9px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .gantt-bar-actions {
          position: absolute;
          right: -30px;
          top: 50%;
          transform: translateY(-50%);
          display: flex;
          gap: 4px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        
        .gantt-bar-container:hover .gantt-bar-actions {
          opacity: 1;
        }
        
        .gantt-bar-action-btn {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          border: none;
          background: rgba(30, 30, 45, 0.9);
          color: #888;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        
        .gantt-bar-action-btn:hover {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .gantt-bar-action-btn.break-btn:hover {
          background: rgba(239, 68, 68, 0.2);
          color: #ef4444;
        }
        
        /* Break Modal Styles */
        .break-modal-content {
          padding: 20px;
        }
        
        .break-reason-list {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 16px;
        }
        
        .break-reason-chip {
          padding: 8px 14px;
          border-radius: 20px;
          font-size: 12px;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          color: #ccc;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .break-reason-chip:hover,
        .break-reason-chip.selected {
          background: rgba(245, 158, 11, 0.2);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .existing-breaks-list {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .existing-break-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px;
          background: rgba(30, 30, 45, 0.5);
          border-radius: 8px;
          margin-bottom: 8px;
        }
        
        .existing-break-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        
        .existing-break-info span:first-child {
          font-size: 13px;
          color: #fff;
        }
        
        .existing-break-info span:last-child {
          font-size: 11px;
          color: #888;
        }
        
        .remove-break-btn {
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid rgba(239, 68, 68, 0.3);
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .remove-break-btn:hover {
          background: rgba(239, 68, 68, 0.2);
          border-color: #ef4444;
        }
        
        /* Gantt Metrics Panel Styles */
        .gantt-with-metrics {
          display: flex;
          flex: 1;
          overflow: hidden;
        }
        
        .gantt-main {
          flex: 1;
          overflow: auto;
          min-width: 0;
        }
        
        .gantt-metrics-panel {
          width: 420px;
          flex-shrink: 0;
          background: rgba(15, 15, 25, 0.95);
          border-left: 1px solid rgba(245, 158, 11, 0.2);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        
        .gantt-metrics-header {
          display: flex;
          background: rgba(245, 158, 11, 0.1);
          border-bottom: 1px solid rgba(245, 158, 11, 0.2);
          font-size: 10px;
          font-weight: 600;
          color: #f59e0b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .gantt-metrics-header-row {
          display: flex;
          min-height: 56px;
          align-items: center;
        }
        
        .gantt-metrics-col {
          padding: 8px 6px;
          text-align: center;
          border-right: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .gantt-metrics-col.duration { width: 50px; }
        .gantt-metrics-col.tonnes { width: 65px; }
        .gantt-metrics-col.actual-tonnes { width: 65px; }
        .gantt-metrics-col.footage { width: 50px; }
        .gantt-metrics-col.actual-footage { width: 50px; }
        .gantt-metrics-col.progress { width: 50px; }
        .gantt-metrics-col.comment { flex: 1; min-width: 90px; text-align: left; }
        
        .gantt-metrics-body {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
        }
        
        .gantt-metrics-row {
          display: flex;
          align-items: center;
          min-height: 48px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.05);
          transition: background 0.2s;
        }
        
        .gantt-metrics-row:hover {
          background: rgba(245, 158, 11, 0.05);
        }
        
        .gantt-metrics-row .gantt-metrics-col {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          color: #ccc;
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
        }
        
        .gantt-metrics-row .gantt-metrics-col.comment {
          justify-content: flex-start;
          font-family: 'Inter', sans-serif;
          font-size: 11px;
          color: #888;
          padding-left: 10px;
        }
        
        .metrics-value {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }
        
        .metrics-value .planned {
          color: #888;
          font-size: 10px;
        }
        
        .metrics-value .actual {
          color: #10b981;
          font-weight: 600;
        }
        
        .metrics-value .actual.behind {
          color: #ef4444;
        }
        
        .metrics-value .actual.ahead {
          color: #10b981;
        }
        
        .metrics-progress-bar {
          width: 40px;
          height: 6px;
          background: rgba(100, 100, 120, 0.3);
          border-radius: 3px;
          overflow: hidden;
        }
        
        .metrics-progress-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s;
        }
        
        .metrics-progress-fill.complete {
          background: linear-gradient(90deg, #10b981, #059669);
        }
        
        .metrics-progress-fill.in-progress {
          background: linear-gradient(90deg, #f59e0b, #d97706);
        }
        
        .metrics-progress-fill.not-started {
          background: rgba(100, 100, 120, 0.5);
        }
        
        .comment-input {
          width: 100%;
          background: transparent;
          border: none;
          color: #ccc;
          font-size: 11px;
          padding: 4px 0;
          outline: none;
          font-family: 'Inter', sans-serif;
        }
        
        .comment-input::placeholder {
          color: #555;
          font-style: italic;
        }
        
        .comment-input:focus {
          background: rgba(245, 158, 11, 0.1);
          border-radius: 4px;
          padding: 4px 6px;
          margin: -4px -6px;
          width: calc(100% + 12px);
        }
        
        .gantt-metrics-summary {
          padding: 12px;
          background: rgba(20, 20, 35, 0.8);
          border-top: 1px solid rgba(245, 158, 11, 0.2);
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        
        .metrics-summary-item {
          text-align: center;
          padding: 8px;
          background: rgba(30, 30, 45, 0.5);
          border-radius: 6px;
        }
        
        .metrics-summary-item .label {
          font-size: 9px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 4px;
        }
        
        .metrics-summary-item .value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
          font-weight: 600;
          color: #f59e0b;
        }
        
        .metrics-summary-item .subvalue {
          font-size: 10px;
          color: #666;
          margin-top: 2px;
        }
        
        /* Column Filter Styles */
        .filter-toggle-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          color: #888;
          transition: all 0.2s;
        }
        
        .filter-toggle-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .filter-toggle-btn.active {
          background: rgba(245, 158, 11, 0.15);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .filter-toggle-btn .filter-count {
          background: #f59e0b;
          color: #000;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 10px;
          margin-left: 4px;
        }
        
        .clear-filters-btn {
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #ef4444;
          transition: all 0.2s;
        }
        
        .clear-filters-btn:hover {
          background: rgba(239, 68, 68, 0.2);
          border-color: #ef4444;
        }
        
        .filter-row {
          background: rgba(20, 20, 35, 0.8);
          border-bottom: 1px solid rgba(245, 158, 11, 0.15);
        }
        
        .filter-row td {
          padding: 8px 10px !important;
          vertical-align: middle;
        }
        
        .filter-input {
          width: 100%;
          padding: 6px 8px;
          border-radius: 6px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #ccc;
          font-size: 11px;
          outline: none;
          transition: all 0.2s;
        }
        
        .filter-input:focus {
          border-color: #f59e0b;
          background: rgba(40, 40, 55, 0.9);
        }
        
        .filter-input::placeholder {
          color: #555;
        }
        
        .filter-input-group {
          display: flex;
          gap: 4px;
          align-items: center;
        }
        
        .filter-input-group .filter-input {
          width: 50%;
        }
        
        .filter-input-group span {
          color: #555;
          font-size: 10px;
        }
        
        .filter-select {
          width: 100%;
          padding: 6px 8px;
          border-radius: 6px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #ccc;
          font-size: 11px;
          outline: none;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .filter-select:focus {
          border-color: #f59e0b;
        }
        
        .filter-date-input {
          width: 100%;
          padding: 5px 6px;
          border-radius: 6px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #ccc;
          font-size: 10px;
          outline: none;
        }
        
        .filter-date-input:focus {
          border-color: #f59e0b;
        }
        
        .filter-results-info {
          font-size: 12px;
          color: #888;
          padding: 8px 0;
        }
        
        .filter-results-info strong {
          color: #f59e0b;
        }
        
        /* S-Curves Styles */
        .scurve-container {
          padding: 24px;
        }
        
        .scurve-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .scurve-metric-selector {
          display: flex;
          gap: 8px;
          background: rgba(30, 30, 45, 0.8);
          padding: 6px;
          border-radius: 10px;
          border: 1px solid rgba(245, 158, 11, 0.2);
        }
        
        .scurve-metric-btn {
          padding: 10px 18px;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: #888;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .scurve-metric-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          color: #ccc;
        }
        
        .scurve-metric-btn.active {
          background: linear-gradient(135deg, #f59e0b, #d97706);
          color: #000;
          font-weight: 600;
        }
        
        /* S-Curve Description Box */
        .scurve-description {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 20px 24px;
          margin-bottom: 24px;
        }
        
        .scurve-description-content h4 {
          margin: 0 0 12px 0;
          font-size: 14px;
          font-weight: 600;
          color: #f59e0b;
        }
        
        .scurve-description-content p {
          margin: 0 0 16px 0;
          font-size: 13px;
          line-height: 1.6;
          color: #aaa;
        }
        
        .scurve-description-content p strong {
          color: #fff;
        }
        
        .scurve-description-legend {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }
        
        .scurve-desc-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12px;
          color: #888;
        }
        
        .scurve-desc-item strong {
          color: #ccc;
        }
        
        .scurve-desc-line {
          width: 24px;
          height: 3px;
          border-radius: 2px;
          flex-shrink: 0;
        }
        
        .scurve-desc-line.planned {
          background: #3b82f6;
        }
        
        .scurve-desc-line.actual {
          background: #f59e0b;
        }
        
        .scurve-desc-line.forecast {
          background: repeating-linear-gradient(
            90deg,
            #f59e0b,
            #f59e0b 4px,
            transparent 4px,
            transparent 7px
          );
        }
        
        .scurve-desc-line.today {
          background: repeating-linear-gradient(
            90deg,
            #10b981,
            #10b981 3px,
            transparent 3px,
            transparent 6px
          );
        }
        
        /* Baseline Styles */
        .baseline-controls {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: rgba(20, 20, 35, 0.8);
          border-radius: 10px;
          border: 1px solid rgba(245, 158, 11, 0.15);
          margin-bottom: 16px;
        }
        
        .baseline-label {
          font-size: 12px;
          color: #888;
          font-weight: 500;
        }
        
        .baseline-select {
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #ccc;
          font-size: 12px;
          min-width: 180px;
          cursor: pointer;
        }
        
        .baseline-select:focus {
          border-color: #f59e0b;
          outline: none;
        }
        
        .baseline-btn {
          padding: 8px 14px;
          border-radius: 6px;
          border: 1px solid rgba(245, 158, 11, 0.3);
          background: rgba(245, 158, 11, 0.1);
          color: #f59e0b;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s;
        }
        
        .baseline-btn:hover {
          background: rgba(245, 158, 11, 0.2);
          border-color: #f59e0b;
        }
        
        .baseline-btn.primary {
          background: linear-gradient(135deg, #f59e0b, #d97706);
          border: none;
          color: #000;
        }
        
        .baseline-btn.primary:hover {
          opacity: 0.9;
        }
        
        .baseline-btn.danger {
          border-color: rgba(239, 68, 68, 0.3);
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }
        
        .baseline-btn.danger:hover {
          background: rgba(239, 68, 68, 0.2);
          border-color: #ef4444;
        }
        
        .baseline-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
        }
        
        .baseline-toggle label {
          font-size: 12px;
          color: #888;
          cursor: pointer;
        }
        
        .baseline-toggle input[type="checkbox"] {
          width: 16px;
          height: 16px;
          accent-color: #f59e0b;
          cursor: pointer;
        }
        
        /* Baseline bar in Gantt */
        .gantt-baseline-bar {
          position: absolute;
          height: 8px;
          bottom: -2px;
          background: rgba(100, 100, 120, 0.5);
          border: 1px dashed rgba(150, 150, 170, 0.5);
          border-radius: 4px;
          pointer-events: none;
          transition: all 0.2s ease;
        }
        
        .gantt-baseline-bar.overlay {
          height: 6px;
          border-style: solid;
          border-width: 1px;
          opacity: 0.9;
        }
        
        .gantt-baseline-bar.delayed {
          border-color: rgba(239, 68, 68, 0.5);
          background: rgba(239, 68, 68, 0.2);
        }
        
        .gantt-baseline-bar.ahead {
          border-color: rgba(16, 185, 129, 0.5);
          background: rgba(16, 185, 129, 0.2);
        }
        
        /* Baseline item with overlay active */
        .baseline-item.overlay-active {
          background: rgba(245, 158, 11, 0.08);
        }
        
        /* Baseline variance indicators */
        .variance-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 10px;
          font-weight: 600;
          font-family: 'JetBrains Mono', monospace;
        }
        
        .variance-badge.positive {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
        }
        
        .variance-badge.negative {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
        }
        
        .variance-badge.neutral {
          background: rgba(100, 100, 120, 0.2);
          color: #888;
        }
        
        /* Baseline Modal */
        .baseline-list {
          max-height: 300px;
          overflow-y: auto;
          margin-top: 16px;
        }
        
        .baseline-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: rgba(30, 30, 45, 0.5);
          border-radius: 8px;
          margin-bottom: 8px;
          border: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .baseline-item.active {
          border-color: #f59e0b;
          background: rgba(245, 158, 11, 0.1);
        }
        
        .baseline-item-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .baseline-item-name {
          font-size: 14px;
          font-weight: 500;
          color: #fff;
        }
        
        .baseline-item-date {
          font-size: 11px;
          color: #666;
        }
        
        .baseline-item-actions {
          display: flex;
          gap: 8px;
        }
        
        /* Baseline comparison summary */
        .baseline-summary {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          padding: 16px;
          background: rgba(30, 30, 45, 0.6);
          border-radius: 10px;
          border: 1px solid rgba(245, 158, 11, 0.15);
          margin-bottom: 16px;
        }
        
        .baseline-summary-item {
          text-align: center;
        }
        
        .baseline-summary-item .label {
          font-size: 10px;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 6px;
        }
        
        .baseline-summary-item .value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 18px;
          font-weight: 600;
        }
        
        .baseline-summary-item .value.positive { color: #10b981; }
        .baseline-summary-item .value.negative { color: #ef4444; }
        .baseline-summary-item .value.neutral { color: #888; }
        
        /* Resource Management Styles */
        .resource-container {
          padding: 24px;
        }
        
        .resource-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .resource-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-bottom: 24px;
        }
        
        .resource-panel {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 20px;
        }
        
        .resource-panel-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
          font-size: 14px;
          font-weight: 600;
          color: #fff;
        }
        
        .resource-panel-title .icon {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .resource-table {
          width: 100%;
          border-collapse: collapse;
        }
        
        .resource-table th {
          text-align: left;
          padding: 10px 12px;
          font-size: 11px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .resource-table td {
          padding: 12px;
          font-size: 13px;
          color: #ccc;
          border-bottom: 1px solid rgba(245, 158, 11, 0.05);
        }
        
        .resource-table tr:hover td {
          background: rgba(245, 158, 11, 0.05);
        }
        
        .resource-color-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          display: inline-block;
          margin-right: 8px;
        }
        
        .resource-type-badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .resource-type-badge.equipment {
          background: rgba(59, 130, 246, 0.2);
          color: #3b82f6;
        }
        
        .resource-type-badge.crew {
          background: rgba(168, 85, 247, 0.2);
          color: #8b5cf6;
        }
        
        .resource-capacity {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 600;
        }
        
        .resource-actions {
          display: flex;
          gap: 6px;
        }
        
        .resource-action-btn {
          padding: 4px 8px;
          border-radius: 4px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: transparent;
          color: #888;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .resource-action-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          color: #f59e0b;
          border-color: #f59e0b;
        }
        
        .resource-action-btn.danger:hover {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border-color: #ef4444;
        }
        
        /* Resource Utilization Chart */
        .utilization-chart-container {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 24px;
        }
        
        .utilization-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        
        .resource-filter-select {
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #ccc;
          font-size: 12px;
          cursor: pointer;
        }
        
        /* Conflict Alert Styles */
        .conflict-panel {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 24px;
        }
        
        .conflict-panel.no-conflicts {
          background: rgba(16, 185, 129, 0.1);
          border-color: rgba(16, 185, 129, 0.3);
        }
        
        .conflict-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
        }
        
        .conflict-header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #ef4444;
        }
        
        .conflict-panel.no-conflicts .conflict-header h3 {
          color: #10b981;
        }
        
        .conflict-count {
          background: #ef4444;
          color: #fff;
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 600;
        }
        
        .conflict-list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 12px;
        }
        
        .conflict-item {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: 8px;
          padding: 12px;
        }
        
        .conflict-item-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        
        .conflict-resource-name {
          font-weight: 600;
          color: #fff;
          font-size: 13px;
        }
        
        .conflict-overby {
          background: #ef4444;
          color: #fff;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }
        
        .conflict-details {
          font-size: 11px;
          color: #888;
        }
        
        .conflict-activities {
          margin-top: 8px;
          font-size: 11px;
          color: #666;
        }
        
        /* Resource Assignment Panel */
        .assignment-panel {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 20px;
        }
        
        .assignment-grid {
          display: grid;
          grid-template-columns: 200px repeat(auto-fill, minmax(80px, 1fr));
          gap: 1px;
          background: rgba(245, 158, 11, 0.1);
          border-radius: 8px;
          overflow: hidden;
        }
        
        .assignment-header-cell {
          background: rgba(30, 30, 45, 0.9);
          padding: 10px 12px;
          font-size: 11px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .assignment-cell {
          background: rgba(30, 30, 45, 0.8);
          padding: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .assignment-cell.activity-name {
          justify-content: flex-start;
          font-size: 12px;
          color: #ccc;
        }
        
        .assignment-input {
          width: 40px;
          padding: 4px 6px;
          border-radius: 4px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(20, 20, 35, 0.8);
          color: #fff;
          font-size: 12px;
          text-align: center;
        }
        
        .assignment-input:focus {
          border-color: #f59e0b;
          outline: none;
        }
        
        .assignment-input.conflict {
          border-color: #ef4444;
          background: rgba(239, 68, 68, 0.1);
        }
        
        /* Resource conflict indicator in Gantt */
        .gantt-conflict-indicator {
          position: absolute;
          top: -4px;
          right: -4px;
          width: 14px;
          height: 14px;
          background: #ef4444;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          color: #fff;
          font-weight: bold;
          border: 2px solid rgba(30, 30, 45, 0.9);
          z-index: 15;
        }
        
        /* Resource Calendar Styles */
        .calendar-day-selector {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        
        .calendar-day-btn {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #888;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          transition: all 0.2s;
        }
        
        .calendar-day-btn.active {
          background: rgba(16, 185, 129, 0.2);
          border-color: #10b981;
          color: #10b981;
        }
        
        .calendar-day-btn:hover {
          border-color: #f59e0b;
        }
        
        .non-working-period-list {
          max-height: 200px;
          overflow-y: auto;
          margin-top: 12px;
        }
        
        .non-working-period-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: 6px;
          margin-bottom: 8px;
        }
        
        .non-working-period-item .period-info {
          font-size: 12px;
        }
        
        .non-working-period-item .period-dates {
          color: #ef4444;
          font-weight: 500;
        }
        
        .non-working-period-item .period-reason {
          color: #888;
          margin-top: 2px;
        }
        
        /* Resource Leveling Styles */
        .leveling-options {
          display: grid;
          gap: 16px;
          margin-bottom: 20px;
        }
        
        .leveling-method-selector {
          display: flex;
          gap: 8px;
        }
        
        .leveling-method-btn {
          flex: 1;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #888;
          cursor: pointer;
          text-align: center;
          transition: all 0.2s;
        }
        
        .leveling-method-btn.active {
          background: rgba(245, 158, 11, 0.2);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .leveling-method-btn:hover {
          border-color: #f59e0b;
        }
        
        .leveling-method-btn .method-title {
          font-weight: 600;
          font-size: 13px;
          margin-bottom: 4px;
        }
        
        .leveling-method-btn .method-desc {
          font-size: 10px;
          opacity: 0.7;
        }
        
        .leveling-preview {
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.3);
          border-radius: 8px;
          padding: 16px;
          margin-top: 16px;
        }
        
        .leveling-preview h4 {
          margin: 0 0 12px 0;
          color: #3b82f6;
          font-size: 14px;
        }
        
        .leveling-stats {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }
        
        .leveling-stat {
          background: rgba(0, 0, 0, 0.2);
          padding: 10px;
          border-radius: 6px;
        }
        
        .leveling-stat .stat-label {
          font-size: 10px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .leveling-stat .stat-value {
          font-size: 18px;
          font-weight: 600;
          color: #fff;
          margin-top: 4px;
        }
        
        .leveling-stat .stat-value.warning {
          color: #f59e0b;
        }
        
        .leveling-stat .stat-value.danger {
          color: #ef4444;
        }
        
        .leveling-stat .stat-value.success {
          color: #10b981;
        }
        
        .leveling-changes-list {
          max-height: 200px;
          overflow-y: auto;
          margin-top: 12px;
        }
        
        .leveling-change-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background: rgba(245, 158, 11, 0.1);
          border-radius: 6px;
          margin-bottom: 6px;
          font-size: 12px;
        }
        
        .leveling-change-item .activity-name {
          color: #fff;
          font-weight: 500;
        }
        
        .leveling-change-item .date-change {
          color: #888;
        }
        
        .leveling-change-item .delay-days {
          color: #f59e0b;
          font-weight: 600;
        }
        
        /* Calendar badge in resource table */
        .calendar-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 6px;
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.2);
          border-radius: 4px;
          font-size: 10px;
          color: #3b82f6;
          cursor: pointer;
        }
        
        .calendar-badge:hover {
          background: rgba(59, 130, 246, 0.2);
        }
        
        .calendar-badge.has-restrictions {
          background: rgba(239, 68, 68, 0.1);
          border-color: rgba(239, 68, 68, 0.2);
          color: #ef4444;
        }
        
        /* WBS Styles */
        .wbs-group-row {
          display: flex;
          align-items: center;
          height: 32px;
          background: rgba(30, 30, 45, 0.95);
          border-bottom: 1px solid rgba(245, 158, 11, 0.2);
          cursor: pointer;
          user-select: none;
          transition: background 0.15s;
        }
        
        .wbs-group-row:hover {
          background: rgba(245, 158, 11, 0.1);
        }
        
        .wbs-group-row .wbs-name-cell {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 0 12px;
          font-weight: 600;
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
        }
        
        .wbs-group-row .wbs-code {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          color: #888;
          background: rgba(0, 0, 0, 0.3);
          padding: 2px 6px;
          border-radius: 3px;
        }
        
        .wbs-group-row .wbs-label {
          color: #fff;
        }
        
        .wbs-group-row .wbs-count {
          font-size: 10px;
          color: #666;
          font-weight: 400;
        }
        
        .wbs-expand-btn {
          width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #888;
          font-size: 10px;
          flex-shrink: 0;
        }
        
        .wbs-color-indicator {
          width: 4px;
          height: 20px;
          border-radius: 2px;
          flex-shrink: 0;
        }
        
        .wbs-summary-bar-container {
          position: relative;
          flex: 1;
          height: 100%;
        }
        
        .wbs-summary-bar {
          position: absolute;
          height: 8px;
          top: 50%;
          transform: translateY(-50%);
          border-radius: 4px;
          opacity: 0.4;
        }
        
        .wbs-summary-bar .progress-fill {
          height: 100%;
          border-radius: 4px;
          opacity: 1;
        }
        
        .wbs-tree-panel {
          background: rgba(30, 30, 45, 0.95);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 8px;
          overflow: hidden;
        }
        
        .wbs-tree-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .wbs-tree-list {
          max-height: 350px;
          overflow-y: auto;
        }
        
        .wbs-tree-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.03);
          cursor: pointer;
          transition: background 0.15s;
        }
        
        .wbs-tree-item:hover {
          background: rgba(245, 158, 11, 0.05);
        }
        
        .wbs-tree-item.depth-1 { padding-left: 32px; }
        .wbs-tree-item.depth-2 { padding-left: 52px; }
        .wbs-tree-item.depth-3 { padding-left: 72px; }
        
        .wbs-tree-item .item-color {
          width: 12px;
          height: 12px;
          border-radius: 3px;
          flex-shrink: 0;
        }
        
        .wbs-tree-item .item-code {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          color: #888;
          min-width: 45px;
        }
        
        .wbs-tree-item .item-name {
          flex: 1;
          font-size: 13px;
          color: #ccc;
        }
        
        .wbs-tree-item .item-count {
          font-size: 10px;
          color: #666;
          background: rgba(0, 0, 0, 0.2);
          padding: 2px 8px;
          border-radius: 10px;
        }
        
        .wbs-tree-item .item-actions {
          display: flex;
          gap: 4px;
          opacity: 0;
          transition: opacity 0.15s;
        }
        
        .wbs-tree-item:hover .item-actions {
          opacity: 1;
        }
        
        .wbs-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 500;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        
        .wbs-badge:hover {
          opacity: 0.8;
        }
        
        .groupby-selector {
          display: flex;
          gap: 2px;
          background: rgba(30, 30, 45, 0.9);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 6px;
          padding: 3px;
        }
        
        .groupby-btn {
          padding: 5px 10px;
          border: none;
          background: transparent;
          color: #888;
          font-size: 11px;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.15s;
        }
        
        .groupby-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          color: #ccc;
        }
        
        .groupby-btn.active {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .wbs-assignment-select {
          padding: 4px 8px;
          border-radius: 4px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #ccc;
          font-size: 11px;
          cursor: pointer;
          min-width: 120px;
        }
        
        .wbs-assignment-select:focus {
          outline: none;
          border-color: #f59e0b;
        }
        
        /* WBS Roll-up Summary Styles */
        .wbs-rollup-panel {
          background: rgba(30, 30, 45, 0.95);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 10px;
          margin-bottom: 16px;
          overflow: hidden;
        }
        
        .wbs-rollup-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: rgba(245, 158, 11, 0.1);
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .wbs-rollup-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 14px;
          color: #f59e0b;
        }
        
        .wbs-rollup-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
        }
        
        .wbs-rollup-table th {
          text-align: left;
          padding: 8px 12px;
          background: rgba(0, 0, 0, 0.2);
          color: #888;
          font-weight: 500;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          position: sticky;
          top: 0;
        }
        
        .wbs-rollup-table th.numeric {
          text-align: right;
        }
        
        .wbs-rollup-table td {
          padding: 8px 12px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.03);
          color: #ccc;
        }
        
        .wbs-rollup-table td.numeric {
          text-align: right;
          font-family: 'JetBrains Mono', monospace;
        }
        
        .wbs-rollup-table tr:hover {
          background: rgba(245, 158, 11, 0.05);
        }
        
        .wbs-rollup-table tr.level-0 {
          background: rgba(245, 158, 11, 0.08);
          font-weight: 600;
        }
        
        .wbs-rollup-table tr.level-0 td {
          color: #fff;
        }
        
        .wbs-rollup-table tr.level-1 td:first-child {
          padding-left: 28px;
        }
        
        .wbs-rollup-table tr.level-2 td:first-child {
          padding-left: 44px;
        }
        
        .wbs-rollup-table tr.level-3 td:first-child {
          padding-left: 60px;
        }
        
        .wbs-rollup-table .wbs-code {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          color: #888;
          margin-right: 8px;
        }
        
        .wbs-rollup-table .variance-positive {
          color: #10b981;
        }
        
        .wbs-rollup-table .variance-negative {
          color: #ef4444;
        }
        
        .wbs-rollup-table .progress-cell {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .wbs-rollup-table .progress-bar-mini {
          width: 50px;
          height: 6px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 3px;
          overflow: hidden;
        }
        
        .wbs-rollup-table .progress-bar-mini .fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s;
        }
        
        .wbs-rollup-table .progress-bar-mini .fill.low {
          background: #ef4444;
        }
        
        .wbs-rollup-table .progress-bar-mini .fill.medium {
          background: #f59e0b;
        }
        
        .wbs-rollup-table .progress-bar-mini .fill.high {
          background: #10b981;
        }
        
        .wbs-rollup-totals {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 12px;
          padding: 12px 16px;
          background: rgba(0, 0, 0, 0.2);
          border-top: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .wbs-rollup-total-card {
          text-align: center;
          padding: 8px;
          background: rgba(245, 158, 11, 0.05);
          border-radius: 6px;
        }
        
        .wbs-rollup-total-card .label {
          font-size: 10px;
          color: #888;
          margin-bottom: 4px;
        }
        
        .wbs-rollup-total-card .value {
          font-size: 16px;
          font-weight: 600;
          color: #fff;
        }
        
        .wbs-rollup-total-card .subvalue {
          font-size: 10px;
          color: #666;
          margin-top: 2px;
        }
        
        .wbs-rollup-total-card .variance {
          font-size: 10px;
          margin-top: 2px;
        }
        
        /* WBS Styles */
        .wbs-group-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: rgba(245, 158, 11, 0.1);
          border-bottom: 1px solid rgba(245, 158, 11, 0.2);
          cursor: pointer;
          user-select: none;
        }
        
        .wbs-group-header:hover {
          background: rgba(245, 158, 11, 0.15);
        }
        
        .wbs-group-header.depth-1 {
          padding-left: 24px;
        }
        
        .wbs-group-header.depth-2 {
          padding-left: 44px;
        }
        
        .wbs-group-header.depth-3 {
          padding-left: 64px;
        }
        
        .wbs-expand-icon {
          width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #888;
          transition: transform 0.2s;
        }
        
        .wbs-expand-icon.expanded {
          transform: rotate(90deg);
        }
        
        .wbs-color-bar {
          width: 4px;
          height: 24px;
          border-radius: 2px;
        }
        
        .wbs-group-info {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .wbs-group-code {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          color: #888;
          background: rgba(0, 0, 0, 0.2);
          padding: 2px 6px;
          border-radius: 4px;
        }
        
        .wbs-group-name {
          font-weight: 600;
          font-size: 13px;
          color: #fff;
        }
        
        .wbs-group-stats {
          display: flex;
          gap: 16px;
          font-size: 11px;
          color: #888;
        }
        
        .wbs-group-stat {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        
        .wbs-group-stat .value {
          color: #fff;
          font-weight: 500;
        }
        
        .wbs-summary-bar {
          position: absolute;
          height: 6px;
          top: 50%;
          transform: translateY(-50%);
          border-radius: 3px;
          opacity: 0.6;
          pointer-events: none;
        }
        
        .wbs-tree-container {
          max-height: 400px;
          overflow-y: auto;
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 8px;
          margin-bottom: 16px;
        }
        
        .wbs-tree-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.05);
          cursor: pointer;
        }
        
        .wbs-tree-item:hover {
          background: rgba(245, 158, 11, 0.05);
        }
        
        .wbs-tree-item.selected {
          background: rgba(245, 158, 11, 0.1);
          border-left: 3px solid #f59e0b;
        }
        
        .wbs-tree-item.depth-1 {
          padding-left: 28px;
        }
        
        .wbs-tree-item.depth-2 {
          padding-left: 48px;
        }
        
        .wbs-tree-item.depth-3 {
          padding-left: 68px;
        }
        
        .wbs-tree-item .wbs-code {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          color: #888;
          min-width: 40px;
        }
        
        .wbs-tree-item .wbs-name {
          flex: 1;
          font-size: 13px;
          color: #ccc;
        }
        
        .wbs-tree-item .wbs-count {
          font-size: 11px;
          color: #666;
          background: rgba(0, 0, 0, 0.2);
          padding: 2px 8px;
          border-radius: 10px;
        }
        
        .wbs-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 500;
          cursor: pointer;
        }
        
        .wbs-badge:hover {
          opacity: 0.8;
        }
        
        .groupby-selector {
          display: flex;
          gap: 4px;
          background: rgba(30, 30, 45, 0.8);
          border-radius: 6px;
          padding: 4px;
        }
        
        .groupby-btn {
          padding: 6px 10px;
          border: none;
          background: transparent;
          color: #888;
          font-size: 11px;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .groupby-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          color: #ccc;
        }
        
        .groupby-btn.active {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        /* Gantt Instructions Box */
        .gantt-instructions {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 16px 20px;
          margin-bottom: 16px;
          transition: all 0.3s ease;
        }
        
        .gantt-instructions.collapsed {
          padding: 12px 20px;
        }
        
        .gantt-instructions-header h4 {
          font-size: 14px;
          font-weight: 600;
          color: #f59e0b;
        }
        
        .gantt-instructions-content {
          margin-top: 14px;
        }
        
        .gantt-instructions-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        
        .gantt-instruction-item {
          display: flex;
          gap: 10px;
          align-items: flex-start;
        }
        
        .gantt-instruction-item .instruction-icon {
          font-size: 18px;
          flex-shrink: 0;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(245, 158, 11, 0.1);
          border-radius: 6px;
        }
        
        .gantt-instruction-item strong {
          display: block;
          font-size: 12px;
          color: #fff;
          margin-bottom: 4px;
        }
        
        .gantt-instruction-item p {
          margin: 0;
          font-size: 11px;
          color: #888;
          line-height: 1.4;
        }
        
        @media (max-width: 1400px) {
          .gantt-instructions-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (max-width: 800px) {
          .gantt-instructions-grid {
            grid-template-columns: 1fr;
          }
        }
        
        .scurve-summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }
        
        .scurve-summary-card {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 20px;
        }
        
        .scurve-summary-card .label {
          font-size: 11px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }
        
        .scurve-summary-card .values {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        
        .scurve-summary-card .planned {
          display: flex;
          flex-direction: column;
        }
        
        .scurve-summary-card .planned-label {
          font-size: 10px;
          color: #666;
        }
        
        .scurve-summary-card .planned-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 22px;
          font-weight: 600;
          color: #3b82f6;
        }
        
        .scurve-summary-card .actual {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
        }
        
        .scurve-summary-card .actual-label {
          font-size: 10px;
          color: #666;
        }
        
        .scurve-summary-card .actual-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 22px;
          font-weight: 600;
          color: #f59e0b;
        }
        
        .scurve-summary-card .variance {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid rgba(245, 158, 11, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .scurve-summary-card .variance-label {
          font-size: 11px;
          color: #666;
        }
        
        .scurve-summary-card .variance-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
          font-weight: 600;
        }
        
        .scurve-summary-card .variance-value.positive {
          color: #10b981;
        }
        
        .scurve-summary-card .variance-value.negative {
          color: #ef4444;
        }
        
        .scurve-chart-container {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 24px;
        }
        
        .scurve-chart-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        
        .scurve-chart-title {
          font-size: 16px;
          font-weight: 600;
          color: #fff;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        
        .scurve-legend {
          display: flex;
          gap: 24px;
        }
        
        .scurve-legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #888;
        }
        
        .scurve-legend-line {
          width: 24px;
          height: 3px;
          border-radius: 2px;
        }
        
        .scurve-legend-line.planned {
          background: #3b82f6;
        }
        
        .scurve-legend-line.actual {
          background: #f59e0b;
        }
        
        .scurve-legend-line.forecast {
          background: repeating-linear-gradient(
            90deg,
            #f59e0b,
            #f59e0b 6px,
            transparent 6px,
            transparent 10px
          );
        }
        
        .scurve-legend-line.today {
          background: repeating-linear-gradient(
            90deg,
            #10b981,
            #10b981 4px,
            transparent 4px,
            transparent 8px
          );
        }
        
        .scurve-legend-line.variance {
          background: repeating-linear-gradient(
            90deg,
            rgba(16, 185, 129, 0.3),
            rgba(16, 185, 129, 0.3) 4px,
            transparent 4px,
            transparent 8px
          );
        }
        
        .scurve-status-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        
        .scurve-status-card {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 12px;
          padding: 20px;
          text-align: center;
        }
        
        .scurve-status-card .status-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 36px;
          font-weight: 700;
        }
        
        .scurve-status-card .status-label {
          font-size: 12px;
          color: #888;
          margin-top: 8px;
        }
        
        .scurve-status-card.complete .status-value { color: #10b981; }
        .scurve-status-card.in-progress .status-value { color: #f59e0b; }
        .scurve-status-card.not-started .status-value { color: #666; }
        
        .scurve-insight {
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.3);
          border-radius: 8px;
          padding: 16px 20px;
          margin-top: 20px;
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }
        
        .scurve-insight.ahead {
          background: rgba(16, 185, 129, 0.1);
          border-color: rgba(16, 185, 129, 0.3);
        }
        
        .scurve-insight.behind {
          background: rgba(239, 68, 68, 0.1);
          border-color: rgba(239, 68, 68, 0.3);
        }
        
        .scurve-insight-icon {
          font-size: 20px;
        }
        
        .scurve-insight-text {
          font-size: 13px;
          color: #ccc;
          line-height: 1.5;
        }
        
        .scurve-insight-text strong {
          color: #fff;
        }
        
        .link-mode-active .gantt-bar {
          cursor: crosshair !important;
        }
        
        .gantt-toolbar {
          display: flex;
          gap: 12px;
          align-items: center;
        }
        
        .link-mode-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(30, 30, 45, 0.8);
          color: #888;
        }
        
        .link-mode-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .link-mode-btn.active {
          background: rgba(16, 185, 129, 0.2);
          border-color: #10b981;
          color: #10b981;
        }
        
        .gantt-legend {
          display: flex;
          gap: 20px;
          padding: 12px 20px;
          background: rgba(20, 20, 35, 0.5);
          border-top: 1px solid rgba(245, 158, 11, 0.1);
          font-size: 12px;
          color: #888;
        }
        
        .gantt-legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .legend-color {
          width: 16px;
          height: 16px;
          border-radius: 4px;
        }
        
        .legend-color.dev { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .legend-color.prod { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .legend-color.critical { 
          background: linear-gradient(135deg, #f59e0b, #d97706);
          box-shadow: 0 0 0 2px #ef4444;
        }
        
        .gantt-help-text {
          font-size: 11px;
          color: #666;
          font-style: italic;
        }
        
        /* Timeline Header Styles */
        .gantt-timeline-header {
          display: flex;
          flex-direction: column;
          border-bottom: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(15, 15, 25, 0.9);
          position: sticky;
          top: 0;
          z-index: 20;
        }
        
        .gantt-timeline-row {
          display: flex;
          align-items: center;
          min-height: 28px;
        }
        
        .gantt-timeline-row.primary {
          background: rgba(245, 158, 11, 0.1);
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .gantt-timeline-row.secondary {
          background: rgba(30, 30, 45, 0.5);
        }
        
        .gantt-timeline-label-spacer {
          width: 280px;
          flex-shrink: 0;
          padding: 6px 16px;
          font-size: 11px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 1px;
          border-right: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .gantt-timeline-cells {
          display: flex;
          position: relative;
          min-width: 800px;
        }
        
        .gantt-timeline-cell {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-right: 1px solid rgba(245, 158, 11, 0.1);
          font-size: 11px;
          color: #aaa;
          padding: 4px 2px;
          box-sizing: border-box;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        
        .gantt-timeline-cell.primary-cell {
          font-weight: 600;
          color: #f59e0b;
          font-size: 12px;
        }
        
        .gantt-timeline-cell.weekend {
          background: rgba(100, 100, 120, 0.15);
        }
        
        .gantt-timeline-cell.night-shift {
          background: rgba(30, 30, 60, 0.4);
        }
        
        .gantt-timeline-cell .sublabel {
          font-size: 9px;
          color: #666;
          margin-top: 1px;
        }
        
        .timeline-scale-selector {
          display: flex;
          gap: 4px;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 8px;
          padding: 4px;
        }
        
        .timeline-scale-btn {
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 500;
          cursor: pointer;
          background: transparent;
          border: none;
          color: #888;
          transition: all 0.2s;
        }
        
        .timeline-scale-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          color: #ccc;
        }
        
        .timeline-scale-btn.active {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .gantt-grid-lines {
          position: absolute;
          top: 0;
          left: 280px;
          right: 0;
          bottom: 0;
          pointer-events: none;
          overflow: hidden;
        }
        
        .gantt-grid-line {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: rgba(245, 158, 11, 0.05);
        }
        
        .gantt-grid-line.major {
          background: rgba(245, 158, 11, 0.15);
        }
        
        .gantt-today-line {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 2px;
          background: #ef4444;
          z-index: 15;
        }
        
        .gantt-today-marker {
          position: absolute;
          top: -20px;
          transform: translateX(-50%);
          background: #ef4444;
          color: #fff;
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 4px;
          white-space: nowrap;
        }
        
        .gantt-dependency {
          position: absolute;
          stroke: rgba(245, 158, 11, 0.5);
          stroke-width: 2;
          fill: none;
          pointer-events: none;
        }
        
        /* Activities Table */
        .table-container {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          overflow: hidden;
        }
        
        .table-header {
          padding: 20px 24px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .filters {
          display: flex;
          gap: 12px;
        }
        
        .filter-select {
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 8px;
          padding: 8px 16px;
          color: #ccc;
          font-size: 13px;
          cursor: pointer;
          outline: none;
        }
        
        .filter-select:focus { border-color: #f59e0b; }
        
        .activities-table {
          width: 100%;
          border-collapse: collapse;
        }
        
        .activities-table th {
          text-align: left;
          padding: 16px 20px;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #888;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          background: rgba(15, 15, 25, 0.5);
        }
        
        .activities-table td {
          padding: 16px 20px;
          font-size: 14px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.05);
        }
        
        .activities-table tr:hover td {
          background: rgba(245, 158, 11, 0.05);
        }
        
        .type-badge {
          display: inline-flex;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .type-badge.development {
          background: rgba(59, 130, 246, 0.2);
          color: #3b82f6;
        }
        
        .type-badge.production {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .progress-bar {
          width: 100px;
          height: 6px;
          background: rgba(255,255,255,0.1);
          border-radius: 3px;
          overflow: hidden;
        }
        
        .progress-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s ease;
        }
        
        .progress-fill.complete { background: #10b981; }
        .progress-fill.in-progress { background: #f59e0b; }
        .progress-fill.not-started { background: #666; }
        
        .action-btn {
          background: none;
          border: none;
          color: #666;
          cursor: pointer;
          padding: 6px;
          border-radius: 6px;
          transition: all 0.2s;
        }
        
        .action-btn:hover { background: rgba(245, 158, 11, 0.1); color: #f59e0b; }
        .action-btn.delete:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
        
        /* Inline Editing Styles */
        .editable-cell {
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
          transition: all 0.15s ease;
          display: inline-block;
          min-width: 40px;
        }
        
        .editable-cell:hover {
          background: rgba(245, 158, 11, 0.15);
          box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.3);
        }
        
        .inline-edit-input,
        .inline-edit-select {
          background: rgba(20, 20, 35, 0.95);
          border: 2px solid #f59e0b;
          border-radius: 6px;
          padding: 6px 10px;
          color: #fff;
          font-size: 14px;
          font-family: inherit;
          outline: none;
          width: 100%;
          min-width: 80px;
          box-shadow: 0 0 15px rgba(245, 158, 11, 0.3);
        }
        
        .inline-edit-input:focus,
        .inline-edit-select:focus {
          border-color: #f59e0b;
          box-shadow: 0 0 20px rgba(245, 158, 11, 0.4);
        }
        
        .inline-edit-input[type="number"] {
          font-family: 'JetBrains Mono', monospace;
        }
        
        .inline-edit-input[type="date"] {
          font-family: 'JetBrains Mono', monospace;
        }
        
        .add-row-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 16px;
          background: rgba(30, 30, 45, 0.5);
          border: 2px dashed rgba(245, 158, 11, 0.3);
          border-radius: 8px;
          color: #888;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.2s ease;
          margin-top: 4px;
        }
        
        .add-row-btn:hover {
          background: rgba(245, 158, 11, 0.1);
          border-color: #f59e0b;
          color: #f59e0b;
        }
        
        .table-actions-header {
          display: flex;
          gap: 12px;
        }
        
        .activities-table td.editable {
          padding: 12px 16px;
        }
        
        .type-select-wrapper {
          position: relative;
        }
        
        .inline-type-badge {
          cursor: pointer;
          transition: all 0.15s ease;
        }
        
        .inline-type-badge:hover {
          transform: scale(1.05);
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        }
        
        /* Critical Path View */
        .critical-path-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        
        .critical-list {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 24px;
        }
        
        .critical-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: rgba(30, 30, 45, 0.5);
          border-radius: 12px;
          margin-bottom: 12px;
          border-left: 4px solid;
        }
        
        .critical-item.critical { border-color: #ef4444; }
        .critical-item.non-critical { border-color: #10b981; }
        
        .critical-item-info h4 {
          font-size: 14px;
          color: #fff;
          margin-bottom: 4px;
        }
        
        .critical-item-info p {
          font-size: 12px;
          color: #888;
        }
        
        .slack-badge {
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          margin-left: auto;
        }
        
        .slack-badge.zero {
          background: rgba(239, 68, 68, 0.2);
          color: #ef4444;
        }
        
        .slack-badge.low {
          background: rgba(245, 158, 11, 0.2);
          color: #f59e0b;
        }
        
        .slack-badge.high {
          background: rgba(16, 185, 129, 0.2);
          color: #10b981;
        }
        
        /* Modal */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        
        .modal {
          background: linear-gradient(135deg, #1a1a2e 0%, #0f0f1a 100%);
          border: 1px solid rgba(245, 158, 11, 0.3);
          border-radius: 20px;
          width: 600px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 25px 50px rgba(0,0,0,0.5);
        }
        
        .modal-header {
          padding: 24px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .modal-header h2 {
          font-family: 'JetBrains Mono', monospace;
          font-size: 20px;
          color: #fff;
        }
        
        .modal-close {
          background: none;
          border: none;
          color: #666;
          cursor: pointer;
          padding: 8px;
          border-radius: 8px;
          transition: all 0.2s;
        }
        
        .modal-close:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
        
        .modal-body {
          padding: 24px;
        }
        
        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        
        .form-group {
          margin-bottom: 16px;
        }
        
        .form-group.full { grid-column: span 2; }
        
        .form-group label {
          display: block;
          font-size: 12px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }
        
        .form-group input,
        .form-group select {
          width: 100%;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 10px;
          padding: 12px 16px;
          color: #fff;
          font-size: 14px;
          outline: none;
          transition: all 0.2s;
        }
        
        .form-group input:focus,
        .form-group select:focus {
          border-color: #f59e0b;
          box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.1);
        }
        
        .modal-footer {
          padding: 20px 24px;
          border-top: 1px solid rgba(245, 158, 11, 0.1);
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
        
        /* Tonnage View */
        .tonnage-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 24px;
        }
        
        .tonnage-card {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 24px;
          text-align: center;
        }
        
        .tonnage-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 36px;
          font-weight: 700;
          margin: 16px 0 8px;
        }
        
        .tonnage-value.ore { color: #f59e0b; }
        .tonnage-value.waste { color: #666; }
        .tonnage-value.metal { color: #10b981; }
        
        /* Recent Activity */
        .recent-activity {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 24px;
        }
        
        .activity-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px 0;
          border-bottom: 1px solid rgba(245, 158, 11, 0.05);
        }
        
        .activity-item:last-child { border-bottom: none; }
        
        .activity-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .activity-icon.dev { background: rgba(59, 130, 246, 0.2); color: #3b82f6; }
        .activity-icon.prod { background: rgba(245, 158, 11, 0.2); color: #f59e0b; }
        
        .activity-details h4 {
          font-size: 14px;
          color: #fff;
          margin-bottom: 4px;
        }
        
        .activity-details p {
          font-size: 12px;
          color: #666;
        }
        
        .activity-progress {
          margin-left: auto;
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
          font-weight: 600;
        }
        
        /* Scrollbar */
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: rgba(30, 30, 45, 0.5); }
        ::-webkit-scrollbar-thumb { background: rgba(245, 158, 11, 0.3); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(245, 158, 11, 0.5); }
        
        /* Monte Carlo Styles */
        .mc-container {
          display: grid;
          grid-template-columns: 340px 1fr;
          gap: 24px;
          height: calc(100vh - 180px);
        }
        
        .mc-params-panel {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.95) 0%, rgba(30, 30, 50, 0.9) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        
        .mc-params-header {
          padding: 20px;
          border-bottom: 1px solid rgba(245, 158, 11, 0.1);
          position: sticky;
          top: 0;
          background: rgba(20, 20, 35, 0.98);
          z-index: 10;
        }
        
        .mc-params-body {
          padding: 16px;
          flex: 1;
          overflow-y: auto;
        }
        
        .mc-param-group {
          background: rgba(30, 30, 45, 0.6);
          border: 1px solid rgba(245, 158, 11, 0.1);
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 12px;
          transition: all 0.2s;
        }
        
        .mc-param-group:hover {
          border-color: rgba(245, 158, 11, 0.3);
        }
        
        .mc-param-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .mc-param-label {
          font-size: 13px;
          font-weight: 600;
          color: #fff;
        }
        
        .mc-param-unit {
          font-size: 11px;
          color: #666;
          background: rgba(245, 158, 11, 0.1);
          padding: 2px 8px;
          border-radius: 4px;
        }
        
        .mc-param-dist {
          margin-bottom: 12px;
        }
        
        .mc-param-dist select {
          width: 100%;
          background: rgba(20, 20, 35, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 8px;
          padding: 8px 12px;
          color: #ccc;
          font-size: 12px;
          cursor: pointer;
        }
        
        .mc-param-inputs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        
        .mc-param-inputs.triple {
          grid-template-columns: 1fr 1fr 1fr;
        }
        
        .mc-input-group {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .mc-input-group label {
          font-size: 10px;
          color: #666;
          text-transform: uppercase;
        }
        
        .mc-input-group input {
          background: rgba(20, 20, 35, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 6px;
          padding: 8px 10px;
          color: #fff;
          font-size: 13px;
          font-family: 'JetBrains Mono', monospace;
          width: 100%;
        }
        
        .mc-input-group input:focus {
          outline: none;
          border-color: #f59e0b;
        }
        
        .mc-run-section {
          padding: 20px;
          border-top: 1px solid rgba(245, 158, 11, 0.1);
          background: rgba(20, 20, 35, 0.98);
          position: sticky;
          bottom: 0;
        }
        
        .mc-iterations {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
        }
        
        .mc-iterations label {
          font-size: 12px;
          color: #888;
        }
        
        .mc-iterations input {
          flex: 1;
          background: rgba(30, 30, 45, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.2);
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
        }
        
        .mc-run-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
          border: none;
          border-radius: 10px;
          color: #000;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transition: all 0.2s;
        }
        
        .mc-run-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(245, 158, 11, 0.4);
        }
        
        .mc-run-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        
        .mc-run-btn.running {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
        }
        
        .mc-results-panel {
          display: flex;
          flex-direction: column;
          gap: 20px;
          overflow-y: auto;
        }
        
        .mc-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        
        .mc-stat-card {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 14px;
          padding: 20px;
          position: relative;
          overflow: hidden;
        }
        
        .mc-stat-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #f59e0b, #d97706);
        }
        
        .mc-stat-card.green::before { background: linear-gradient(90deg, #10b981, #059669); }
        .mc-stat-card.blue::before { background: linear-gradient(90deg, #3b82f6, #2563eb); }
        .mc-stat-card.purple::before { background: linear-gradient(90deg, #8b5cf6, #7c3aed); }
        
        .mc-stat-label {
          font-size: 11px;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }
        
        .mc-stat-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 24px;
          font-weight: 700;
          color: #fff;
          margin-bottom: 4px;
        }
        
        .mc-stat-sub {
          font-size: 12px;
          color: #666;
        }
        
        .mc-charts-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        
        .mc-chart-card {
          background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(30, 30, 50, 0.8) 100%);
          border: 1px solid rgba(245, 158, 11, 0.15);
          border-radius: 16px;
          padding: 20px;
        }
        
        .mc-chart-card.full {
          grid-column: span 2;
        }
        
        .mc-percentiles {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 12px;
          margin-top: 20px;
        }
        
        .mc-percentile {
          text-align: center;
          padding: 16px 12px;
          background: rgba(30, 30, 45, 0.6);
          border-radius: 10px;
          border: 1px solid rgba(245, 158, 11, 0.1);
        }
        
        .mc-percentile-label {
          font-size: 11px;
          color: #888;
          margin-bottom: 6px;
        }
        
        .mc-percentile-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 16px;
          font-weight: 600;
          color: #f59e0b;
        }
        
        .mc-sensitivity-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid rgba(245, 158, 11, 0.05);
        }
        
        .mc-sensitivity-bar:last-child { border-bottom: none; }
        
        .mc-sensitivity-label {
          width: 120px;
          font-size: 13px;
          color: #ccc;
        }
        
        .mc-sensitivity-track {
          flex: 1;
          height: 24px;
          background: rgba(30, 30, 45, 0.6);
          border-radius: 6px;
          position: relative;
          overflow: hidden;
        }
        
        .mc-sensitivity-fill {
          position: absolute;
          top: 0;
          height: 100%;
          border-radius: 6px;
          transition: width 0.5s ease;
        }
        
        .mc-sensitivity-fill.positive {
          left: 50%;
          background: linear-gradient(90deg, rgba(16, 185, 129, 0.3), #10b981);
        }
        
        .mc-sensitivity-fill.negative {
          right: 50%;
          background: linear-gradient(270deg, rgba(239, 68, 68, 0.3), #ef4444);
        }
        
        .mc-sensitivity-value {
          width: 60px;
          text-align: right;
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
        }
        
        .mc-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: #666;
          text-align: center;
          padding: 60px;
        }
        
        .mc-empty-state svg {
          margin-bottom: 20px;
          opacity: 0.5;
        }
        
        .mc-empty-state h3 {
          font-size: 18px;
          color: #888;
          margin-bottom: 8px;
        }
        
        .mc-empty-state p {
          font-size: 14px;
          max-width: 300px;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .spinning {
          animation: spin 1s linear infinite;
        }
      `}</style>

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-header">
          <div className="logo-icon">
            <Box size={20} color="#000" />
          </div>
          <div className="logo-text">
            <div>MINEPLAN</div>
            <div className="logo-subtitle">Scheduler Pro</div>
          </div>
        </div>
        
        <nav className="nav-section">
          {navItems.map(item => (
            <div
              key={item.id}
              className={`nav-item ${activeView === item.id ? 'active' : ''}`}
              onClick={() => setActiveView(item.id)}
              title={item.tooltip}
            >
              <item.icon size={20} />
              <span className="nav-label">{item.label}</span>
            </div>
          ))}
        </nav>
        
        <div className="sidebar-footer">
          v1.0.0 • Underground Mining
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="header">
          <div className="header-left">
            <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu size={20} />
            </button>
            <h1 className="page-title">
              {navItems.find(n => n.id === activeView)?.label || 'Dashboard'}
            </h1>
            {/* Auto-save status indicator */}
            <div 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px', 
                marginLeft: '16px',
                padding: '4px 10px',
                borderRadius: '12px',
                background: saveStatus === 'saved' ? 'rgba(16, 185, 129, 0.1)' : 
                           saveStatus === 'saving' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: `1px solid ${saveStatus === 'saved' ? 'rgba(16, 185, 129, 0.3)' : 
                                    saveStatus === 'saving' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
              }}
              title={lastSaved ? `Last saved: ${new Date(lastSaved).toLocaleString()}` : 'Not yet saved'}
            >
              {saveStatus === 'saved' && <CheckCircle size={12} color="#10b981" />}
              {saveStatus === 'saving' && <RefreshCw size={12} color="#f59e0b" style={{ animation: 'spin 1s linear infinite' }} />}
              {saveStatus === 'unsaved' && <Clock size={12} color="#ef4444" />}
              <span style={{ 
                fontSize: '11px', 
                color: saveStatus === 'saved' ? '#10b981' : saveStatus === 'saving' ? '#f59e0b' : '#ef4444'
              }}>
                {saveStatus === 'saved' ? 'Saved' : saveStatus === 'saving' ? 'Saving...' : 'Unsaved'}
              </span>
            </div>
          </div>
          
          <div className="header-actions">
            <div className="search-box">
              <Search size={18} color="#666" />
              <input
                type="text"
                placeholder="Search activities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Project dropdown */}
            <div style={{ position: 'relative' }} className="project-dropdown">
              <button 
                className="btn btn-secondary" 
                onClick={() => {
                  const dropdown = document.getElementById('project-menu');
                  dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
                }}
                title="Project management options"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Save size={18} />
                Project
                <ChevronDown size={14} />
              </button>
              <div 
                id="project-menu"
                style={{ 
                  display: 'none',
                  position: 'absolute', 
                  top: '100%', 
                  right: 0, 
                  marginTop: '4px',
                  background: '#1e1e2e',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                  borderRadius: '8px',
                  padding: '8px 0',
                  minWidth: '200px',
                  zIndex: 1000,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
                }}
              >
                <button
                  onClick={() => { handleExportProject(); document.getElementById('project-menu').style.display = 'none'; }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
                    padding: '10px 16px', background: 'transparent', border: 'none',
                    color: '#fff', fontSize: '13px', cursor: 'pointer', textAlign: 'left'
                  }}
                  onMouseOver={(e) => e.target.style.background = 'rgba(245,158,11,0.1)'}
                  onMouseOut={(e) => e.target.style.background = 'transparent'}
                >
                  <Download size={16} color="#f59e0b" />
                  Export Project (JSON)
                </button>
                <label
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
                    padding: '10px 16px', background: 'transparent', border: 'none',
                    color: '#fff', fontSize: '13px', cursor: 'pointer', textAlign: 'left'
                  }}
                  onMouseOver={(e) => e.target.style.background = 'rgba(245,158,11,0.1)'}
                  onMouseOut={(e) => e.target.style.background = 'transparent'}
                >
                  <Upload size={16} color="#3b82f6" />
                  Import Project (JSON)
                  <input type="file" accept=".json" onChange={(e) => { handleImportProject(e); document.getElementById('project-menu').style.display = 'none'; }} style={{ display: 'none' }} />
                </label>
                <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '8px 0' }}></div>
                <button
                  onClick={() => { resetToDefaults(); document.getElementById('project-menu').style.display = 'none'; }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
                    padding: '10px 16px', background: 'transparent', border: 'none',
                    color: '#ef4444', fontSize: '13px', cursor: 'pointer', textAlign: 'left'
                  }}
                  onMouseOver={(e) => e.target.style.background = 'rgba(239,68,68,0.1)'}
                  onMouseOut={(e) => e.target.style.background = 'transparent'}
                >
                  <RotateCcw size={16} />
                  Reset to Defaults
                </button>
              </div>
            </div>
            
            <button 
              className="btn btn-secondary" 
              onClick={exportToExcel}
              title="Export all data to Excel workbook with multiple sheets"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Download size={18} />
              Excel
            </button>
            <label 
              className="btn btn-secondary" 
              title="Import activities, resources, or WBS from Excel/CSV"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}
            >
              <Upload size={18} />
              Import
              <input 
                type="file" 
                accept=".xlsx,.xls,.csv"
                onChange={handleImportFile}
                style={{ display: 'none' }}
              />
            </label>
            <button className="btn btn-primary" onClick={handleAddActivity}>
              <Plus size={18} />
              New Activity
            </button>
          </div>
        </header>

        <div className="content-area">
          {/* Dashboard View */}
          {activeView === 'dashboard' && (
            <>
              {/* Dashboard Header */}
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>Operations Dashboard</h2>
                <p style={{ fontSize: '12px', color: '#666' }}>Real-time project status and performance metrics</p>
              </div>

              {/* Section 1: Executive KPIs */}
              <div className="dashboard-section">
                <div className="section-header">
                  <span className="section-title">📊 Key Performance Indicators</span>
                </div>
                <div className="kpi-grid">
                  {/* Overall Progress */}
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span className="kpi-label">Overall Progress</span>
                      <Activity size={16} className="kpi-icon" />
                    </div>
                    <div className="kpi-value">
                      {(() => {
                        const totalDuration = activities.reduce((sum, a) => sum + (a.duration || 0), 0);
                        const weightedProgress = activities.reduce((sum, a) => sum + (a.progress || 0) * (a.duration || 1), 0);
                        return totalDuration > 0 ? Math.round(weightedProgress / totalDuration) : 0;
                      })()}%
                    </div>
                    <div className="kpi-progress-ring">
                      <svg viewBox="0 0 36 36">
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="rgba(255,255,255,0.1)"
                          strokeWidth="3"
                        />
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="3"
                          strokeDasharray={`${(() => {
                            const totalDuration = activities.reduce((sum, a) => sum + (a.duration || 0), 0);
                            const weightedProgress = activities.reduce((sum, a) => sum + (a.progress || 0) * (a.duration || 1), 0);
                            return totalDuration > 0 ? Math.round(weightedProgress / totalDuration) : 0;
                          })()}, 100`}
                        />
                      </svg>
                    </div>
                    <div className="kpi-subtext">
                      {activities.filter(a => a.progress === 100).length} of {activities.length} complete
                    </div>
                  </div>

                  {/* Schedule Performance Index */}
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span className="kpi-label">Schedule Performance</span>
                      <Clock size={16} className="kpi-icon" />
                    </div>
                    {(() => {
                      const today = new Date();
                      let plannedComplete = 0;
                      let actualComplete = 0;
                      activities.forEach(a => {
                        const start = parseDate(a.startDate);
                        const end = addDays(start, a.duration);
                        if (end <= today) {
                          plannedComplete += a.duration;
                          actualComplete += a.duration * (a.progress / 100);
                        } else if (start <= today) {
                          const elapsed = daysBetween(start, today);
                          plannedComplete += Math.min(elapsed, a.duration);
                          actualComplete += a.duration * (a.progress / 100);
                        }
                      });
                      const spi = plannedComplete > 0 ? (actualComplete / plannedComplete) : 1;
                      const spiColor = spi >= 1 ? '#10b981' : spi >= 0.9 ? '#f59e0b' : '#ef4444';
                      return (
                        <>
                          <div className="kpi-value" style={{ color: spiColor }}>{spi.toFixed(2)}</div>
                          <div className="kpi-indicator" style={{ background: `${spiColor}22`, color: spiColor }}>
                            {spi >= 1 ? '✓ On Track' : spi >= 0.9 ? '⚠ At Risk' : '✗ Behind'}
                          </div>
                          <div className="kpi-subtext">SPI = Earned / Planned</div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Critical Path */}
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span className="kpi-label">Critical Path</span>
                      <Zap size={16} className="kpi-icon" style={{ color: '#ef4444' }} />
                    </div>
                    <div className="kpi-value">{criticalActivities.length}</div>
                    <div className="kpi-indicator" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
                      {criticalActivities.length} critical activities
                    </div>
                    <div className="kpi-subtext">
                      {(() => {
                        const criticalProgress = criticalActivities.length > 0
                          ? Math.round(criticalActivities.reduce((sum, id) => {
                              const a = activities.find(act => act.id === id);
                              return sum + (a?.progress || 0);
                            }, 0) / criticalActivities.length)
                          : 0;
                        return `${criticalProgress}% critical progress`;
                      })()}
                    </div>
                  </div>

                  {/* Resource Conflicts */}
                  <div className="kpi-card">
                    <div className="kpi-header">
                      <span className="kpi-label">Resource Status</span>
                      <Truck size={16} className="kpi-icon" />
                    </div>
                    <div className="kpi-value" style={{ color: resourceConflicts.length > 0 ? '#ef4444' : '#10b981' }}>
                      {resourceConflicts.length > 0 ? resourceConflicts.length : '✓'}
                    </div>
                    <div className="kpi-indicator" style={{ 
                      background: resourceConflicts.length > 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                      color: resourceConflicts.length > 0 ? '#ef4444' : '#10b981'
                    }}>
                      {resourceConflicts.length > 0 ? `${resourceConflicts.length} conflicts` : 'No conflicts'}
                    </div>
                    <div className="kpi-subtext">{resources.length} resources tracked</div>
                  </div>
                </div>
              </div>

              {/* Section 2: Production & Development Metrics */}
              <div className="dashboard-row">
                {/* Production Performance */}
                <div className="dashboard-section half">
                  <div className="section-header">
                    <span className="section-title">⛏️ Production Performance</span>
                  </div>
                  <div className="metrics-grid">
                    <div className="metric-item">
                      <div className="metric-label">Planned Tonnes</div>
                      <div className="metric-value">{(activities.reduce((sum, a) => sum + (a.tonnes || 0), 0) / 1000).toFixed(1)}k</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Actual Tonnes</div>
                      <div className="metric-value">{(activities.reduce((sum, a) => sum + (a.actualTonnes || 0), 0) / 1000).toFixed(1)}k</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Variance</div>
                      {(() => {
                        const planned = activities.reduce((sum, a) => sum + (a.tonnes || 0), 0);
                        const actual = activities.reduce((sum, a) => sum + (a.actualTonnes || 0), 0);
                        const variance = planned > 0 ? Math.round((actual - planned) / planned * 100) : 0;
                        return (
                          <div className="metric-value" style={{ color: variance >= 0 ? '#10b981' : '#ef4444' }}>
                            {variance >= 0 ? '+' : ''}{variance}%
                          </div>
                        );
                      })()}
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Avg Grade</div>
                      <div className="metric-value">{stats.avgGrade.toFixed(2)} g/t</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Metal Content</div>
                      <div className="metric-value">{stats.metalContent.toFixed(1)} t</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Production Rate</div>
                      <div className="metric-value">
                        {(() => {
                          const prodActivities = activities.filter(a => a.type === 'production' && a.tonnes > 0);
                          const totalDays = prodActivities.reduce((sum, a) => sum + a.duration, 0);
                          const totalTonnes = prodActivities.reduce((sum, a) => sum + a.tonnes, 0);
                          return totalDays > 0 ? Math.round(totalTonnes / totalDays) : 0;
                        })()} t/day
                      </div>
                    </div>
                  </div>
                </div>

                {/* Development Progress */}
                <div className="dashboard-section half">
                  <div className="section-header">
                    <span className="section-title">🚧 Development Progress</span>
                  </div>
                  <div className="metrics-grid">
                    <div className="metric-item">
                      <div className="metric-label">Planned Meters</div>
                      <div className="metric-value">{activities.reduce((sum, a) => sum + (a.footage || 0), 0)} m</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Actual Meters</div>
                      <div className="metric-value">{activities.reduce((sum, a) => sum + (a.actualFootage || 0), 0)} m</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Variance</div>
                      {(() => {
                        const planned = activities.reduce((sum, a) => sum + (a.footage || 0), 0);
                        const actual = activities.reduce((sum, a) => sum + (a.actualFootage || 0), 0);
                        const variance = planned > 0 ? Math.round((actual - planned) / planned * 100) : 0;
                        return (
                          <div className="metric-value" style={{ color: variance >= 0 ? '#10b981' : '#ef4444' }}>
                            {variance >= 0 ? '+' : ''}{variance}%
                          </div>
                        );
                      })()}
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Dev Activities</div>
                      <div className="metric-value">{activities.filter(a => a.type === 'development').length}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Advance Rate</div>
                      <div className="metric-value">
                        {(() => {
                          const devActivities = activities.filter(a => a.type === 'development' && a.footage > 0);
                          const totalDays = devActivities.reduce((sum, a) => sum + a.duration, 0);
                          const totalMeters = devActivities.reduce((sum, a) => sum + a.footage, 0);
                          return totalDays > 0 ? (totalMeters / totalDays).toFixed(1) : 0;
                        })()} m/day
                      </div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Dev Tonnes</div>
                      <div className="metric-value">
                        {(activities.filter(a => a.type === 'development').reduce((sum, a) => sum + (a.tonnes || 0), 0) / 1000).toFixed(1)}k
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Zone Performance */}
              <div className="dashboard-section">
                <div className="section-header">
                  <span className="section-title">🗺️ Zone Performance Breakdown</span>
                </div>
                <div className="zone-grid">
                  {['North', 'South', 'East', 'West'].map(zone => {
                    const zoneActs = activities.filter(a => a.zone === zone);
                    if (zoneActs.length === 0) return null;
                    const plannedTonnes = zoneActs.reduce((sum, a) => sum + (a.tonnes || 0), 0);
                    const actualTonnes = zoneActs.reduce((sum, a) => sum + (a.actualTonnes || 0), 0);
                    const plannedMeters = zoneActs.reduce((sum, a) => sum + (a.footage || 0), 0);
                    const actualMeters = zoneActs.reduce((sum, a) => sum + (a.actualFootage || 0), 0);
                    const totalDuration = zoneActs.reduce((sum, a) => sum + (a.duration || 0), 0);
                    const weightedProgress = zoneActs.reduce((sum, a) => sum + (a.progress || 0) * (a.duration || 1), 0);
                    const progress = totalDuration > 0 ? Math.round(weightedProgress / totalDuration) : 0;
                    const zoneColors = { North: '#3b82f6', South: '#10b981', East: '#f59e0b', West: '#8b5cf6' };
                    
                    return (
                      <div key={zone} className="zone-card" style={{ borderLeftColor: zoneColors[zone] }}>
                        <div className="zone-header">
                          <span className="zone-name">{zone} Zone</span>
                          <span className="zone-progress" style={{ color: zoneColors[zone] }}>{progress}%</span>
                        </div>
                        <div className="zone-progress-bar">
                          <div className="zone-progress-fill" style={{ width: `${progress}%`, background: zoneColors[zone] }}></div>
                        </div>
                        <div className="zone-stats">
                          <div className="zone-stat">
                            <span className="zone-stat-value">{zoneActs.length}</span>
                            <span className="zone-stat-label">Activities</span>
                          </div>
                          <div className="zone-stat">
                            <span className="zone-stat-value">{(plannedTonnes / 1000).toFixed(1)}k</span>
                            <span className="zone-stat-label">Plan t</span>
                          </div>
                          <div className="zone-stat">
                            <span className="zone-stat-value" style={{ color: actualTonnes >= plannedTonnes * (progress/100) ? '#10b981' : '#ef4444' }}>
                              {(actualTonnes / 1000).toFixed(1)}k
                            </span>
                            <span className="zone-stat-label">Actual t</span>
                          </div>
                          <div className="zone-stat">
                            <span className="zone-stat-value">{plannedMeters}</span>
                            <span className="zone-stat-label">Plan m</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 4: Charts Row */}
              <div className="charts-grid">
                <div className="chart-card">
                  <div className="chart-title">
                    <TrendingUp size={20} color="#f59e0b" />
                    Monthly Production Schedule
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={monthlyData}>
                      <defs>
                        <linearGradient id="oreGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="wasteGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#666" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#666" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="month" stroke="#666" fontSize={11} />
                      <YAxis stroke="#666" fontSize={11} />
                      <Tooltip
                        contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Area type="monotone" dataKey="ore" name="Ore (t)" stroke="#f59e0b" fill="url(#oreGrad)" strokeWidth={2} />
                      <Area type="monotone" dataKey="waste" name="Waste (t)" stroke="#666" fill="url(#wasteGrad)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="chart-card">
                  <div className="chart-title">
                    <Layers size={20} color="#f59e0b" />
                    Activity Distribution
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Complete', value: activities.filter(a => a.progress === 100).length, fill: '#10b981' },
                          { name: 'In Progress', value: activities.filter(a => a.progress > 0 && a.progress < 100).length, fill: '#f59e0b' },
                          { name: 'Not Started', value: activities.filter(a => a.progress === 0).length, fill: '#666' }
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                        labelLine={false}
                      >
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Section 5: Active Operations & Upcoming */}
              <div className="dashboard-row">
                {/* Active Operations */}
                <div className="dashboard-section half">
                  <div className="section-header">
                    <span className="section-title">🔄 Active Operations</span>
                    <span className="section-count">{activities.filter(a => a.progress > 0 && a.progress < 100).length}</span>
                  </div>
                  <div className="activity-list">
                    {activities.filter(a => a.progress > 0 && a.progress < 100).slice(0, 5).map(activity => (
                      <div key={activity.id} className="activity-row">
                        <div className="activity-color" style={{ background: activity.type === 'development' ? '#3b82f6' : '#10b981' }}></div>
                        <div className="activity-info">
                          <div className="activity-name">{activity.name}</div>
                          <div className="activity-meta">{activity.zone} • {activity.crew}</div>
                        </div>
                        <div className="activity-progress-container">
                          <div className="activity-progress-bar">
                            <div className="activity-progress-fill" style={{ width: `${activity.progress}%` }}></div>
                          </div>
                          <span className="activity-progress-text">{activity.progress}%</span>
                        </div>
                      </div>
                    ))}
                    {activities.filter(a => a.progress > 0 && a.progress < 100).length === 0 && (
                      <div className="empty-state">No activities in progress</div>
                    )}
                  </div>
                </div>

                {/* Upcoming Activities */}
                <div className="dashboard-section half">
                  <div className="section-header">
                    <span className="section-title">📅 Upcoming Activities</span>
                    <span className="section-count">{activities.filter(a => a.progress === 0).length}</span>
                  </div>
                  <div className="activity-list">
                    {activities
                      .filter(a => a.progress === 0)
                      .sort((a, b) => parseDate(a.startDate) - parseDate(b.startDate))
                      .slice(0, 5)
                      .map(activity => (
                        <div key={activity.id} className="activity-row">
                          <div className="activity-color" style={{ background: activity.type === 'development' ? '#3b82f6' : '#10b981' }}></div>
                          <div className="activity-info">
                            <div className="activity-name">{activity.name}</div>
                            <div className="activity-meta">{activity.zone} • {activity.duration} days</div>
                          </div>
                          <div className="activity-date">
                            <div className="date-value">{activity.startDate}</div>
                            <div className="date-label">Start</div>
                          </div>
                        </div>
                      ))}
                    {activities.filter(a => a.progress === 0).length === 0 && (
                      <div className="empty-state">No upcoming activities</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 6: Resource Utilization */}
              <div className="dashboard-section">
                <div className="section-header">
                  <span className="section-title">🚜 Resource Utilization</span>
                </div>
                <div className="resource-grid">
                  {resources.map(resource => {
                    const maxUsage = Math.max(...resourceUtilization.map(w => w[`resource_${resource.id}`] || 0), 0);
                    const utilizationPct = resource.capacity > 0 ? (maxUsage / resource.capacity) * 100 : 0;
                    const hasConflict = conflictSummary[resource.id]?.conflictWeeks > 0;
                    
                    return (
                      <div key={resource.id} className="resource-card">
                        <div className="resource-header">
                          <div className="resource-color" style={{ background: resource.color }}></div>
                          <span className="resource-name">{resource.name}</span>
                          {hasConflict && <span className="resource-conflict">⚠️</span>}
                        </div>
                        <div className="resource-bar">
                          <div 
                            className="resource-bar-fill" 
                            style={{ 
                              width: `${Math.min(utilizationPct, 100)}%`,
                              background: hasConflict ? '#ef4444' : utilizationPct > 80 ? '#f59e0b' : '#10b981'
                            }}
                          ></div>
                        </div>
                        <div className="resource-stats">
                          <span>{maxUsage}/{resource.capacity} {resource.unit}</span>
                          <span style={{ color: hasConflict ? '#ef4444' : '#888' }}>{utilizationPct.toFixed(0)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Schedule View (Gantt) */}
          {activeView === 'schedule' && (
            <div className={`gantt-container ${isLinkMode ? 'link-mode-active' : ''}`}>
              <div className="gantt-header">
                <div className="chart-title" style={{ marginBottom: 0 }} title="Interactive Gantt chart for visualizing and managing your mining schedule">
                  <Calendar size={20} color="#f59e0b" />
                  Interactive Schedule
                  {isLinkMode && <span style={{ marginLeft: 12, fontSize: 12, color: '#10b981' }}>🔗 Link Mode Active</span>}
                </div>
                <div className="gantt-toolbar">
                  {/* Group By Selector */}
                  <div className="groupby-selector" title="Group activities in the Gantt chart by category">
                    <button
                      className={`groupby-btn ${ganttGroupBy === 'none' ? 'active' : ''}`}
                      onClick={() => setGanttGroupBy('none')}
                      title="Show all activities ungrouped"
                    >
                      None
                    </button>
                    <button
                      className={`groupby-btn ${ganttGroupBy === 'wbs' ? 'active' : ''}`}
                      onClick={() => setGanttGroupBy('wbs')}
                      title="Group by Work Breakdown Structure"
                    >
                      WBS
                    </button>
                    <button
                      className={`groupby-btn ${ganttGroupBy === 'zone' ? 'active' : ''}`}
                      onClick={() => setGanttGroupBy('zone')}
                      title="Group by mining zone"
                    >
                      Zone
                    </button>
                    <button
                      className={`groupby-btn ${ganttGroupBy === 'type' ? 'active' : ''}`}
                      onClick={() => setGanttGroupBy('type')}
                      title="Group by activity type"
                    >
                      Type
                    </button>
                  </div>
                  
                  <button 
                    className="baseline-btn"
                    onClick={() => {
                      setEditingWbs(null);
                      setWbsForm({ code: '', name: '', parentId: null, color: '#f59e0b' });
                      setShowWbsModal(true);
                    }}
                    title="Add or manage WBS elements"
                    style={{ padding: '6px 10px', fontSize: '11px' }}
                  >
                    <Layers size={14} />
                    + WBS
                  </button>
                  
                  <button 
                    className={`baseline-btn ${exclusionViolations.length > 0 ? 'danger' : ''}`}
                    onClick={() => {
                      setEditingExclusion(null);
                      setExclusionForm({ activityA: '', activityB: '', reason: '', minGapDays: 0 });
                      setShowExclusionModal(true);
                    }}
                    title={exclusionViolations.length > 0 
                      ? `${exclusionViolations.length} exclusion constraint violations! Click to manage.`
                      : "Manage exclusion constraints - prevent activities from overlapping"}
                    style={{ 
                      padding: '6px 10px', 
                      fontSize: '11px',
                      background: exclusionViolations.length > 0 ? 'rgba(239, 68, 68, 0.2)' : undefined,
                      borderColor: exclusionViolations.length > 0 ? 'rgba(239, 68, 68, 0.5)' : undefined,
                      color: exclusionViolations.length > 0 ? '#ef4444' : undefined
                    }}
                  >
                    <AlertTriangle size={14} />
                    Exclusions
                    {exclusionViolations.length > 0 && (
                      <span style={{ 
                        marginLeft: '6px', 
                        background: '#ef4444', 
                        color: '#fff', 
                        padding: '1px 6px', 
                        borderRadius: '10px', 
                        fontSize: '10px' 
                      }}>
                        {exclusionViolations.length}
                      </span>
                    )}
                  </button>
                  
                  <button 
                    className={`link-mode-btn ${isLinkMode ? 'active' : ''}`}
                    onClick={() => { setIsLinkMode(!isLinkMode); setLinkingFrom(null); }}
                    title={isLinkMode ? "Exit dependency linking mode" : "Enter mode to create dependencies between tasks by clicking source then target"}
                  >
                    <Link size={16} />
                    {isLinkMode ? 'Exit Link Mode' : 'Link Tasks'}
                  </button>
                  
                  {/* Timeline Scale Selector */}
                  <div className="timeline-scale-selector" title="Change the time unit displayed in the timeline header">
                    {['shifts', 'days', 'weeks', 'months', 'years'].map(scale => (
                      <button
                        key={scale}
                        className={`timeline-scale-btn ${timelineScale === scale ? 'active' : ''}`}
                        onClick={() => setTimelineScale(scale)}
                        title={scale === 'shifts' ? 'Show day/night shifts' : `Show timeline in ${scale}`}
                      >
                        {scale === 'shifts' ? 'D/N' : scale.charAt(0).toUpperCase() + scale.slice(1)}
                      </button>
                    ))}
                  </div>
                  
                  <div className="gantt-controls" title="Adjust the zoom level of the Gantt chart">
                    {['week', 'month', 'quarter'].map(scale => (
                      <button
                        key={scale}
                        className={`scale-btn ${ganttScale === scale ? 'active' : ''}`}
                        onClick={() => setGanttScale(scale)}
                        title={scale === 'week' ? 'Zoom in for detailed view (10px/day)' : scale === 'month' ? 'Normal zoom level (3px/day)' : 'Zoom out for overview (1px/day)'}
                      >
                        {scale === 'week' ? 'Zoom In' : scale === 'month' ? 'Normal' : 'Zoom Out'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Instructions Box */}
              <div className={`gantt-instructions ${showGanttInstructions ? '' : 'collapsed'}`}>
                <div 
                  className="gantt-instructions-header"
                  onClick={() => setShowGanttInstructions(!showGanttInstructions)}
                  style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <h4 style={{ margin: 0 }}>
                    {showGanttInstructions ? '📖' : '📕'} How to Use the Gantt Chart
                  </h4>
                  <span style={{ fontSize: '12px', color: '#888' }}>
                    {showGanttInstructions ? 'Click to hide ▲' : 'Click to expand ▼'}
                  </span>
                </div>
                {showGanttInstructions && (
                  <div className="gantt-instructions-content">
                    <div className="gantt-instructions-grid">
                      <div className="gantt-instruction-item">
                        <span className="instruction-icon">↔️</span>
                        <div>
                          <strong>Drag to Reschedule</strong>
                          <p>Click and drag any activity bar horizontally to change its start date. Dependencies will automatically cascade.</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item">
                        <span className="instruction-icon">🔗</span>
                        <div>
                          <strong>Create Dependencies</strong>
                          <p>Click "Link Tasks" or drag the handle (○) on a bar, then click the target task to create a finish-to-start dependency.</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item">
                        <span className="instruction-icon">✂️</span>
                        <div>
                          <strong>Add Breaks</strong>
                          <p>Hover over a bar and click the scissors (✂) to add a break/interruption (e.g., maintenance, shutdowns).</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item">
                        <span className="instruction-icon">📊</span>
                        <div>
                          <strong>Track vs Baseline</strong>
                          <p>Save a baseline to compare current dates vs original plan. Variance shows in the metrics panel and on bars.</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item">
                        <span className="instruction-icon">📁</span>
                        <div>
                          <strong>WBS Grouping</strong>
                          <p>Use the Group By selector to organize activities by WBS, Zone, or Type. Click group headers to expand/collapse.</p>
                        </div>
                      </div>
                    </div>
                    <div className="gantt-instructions-tips" style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(245,158,11,0.1)' }}>
                      <span style={{ fontSize: '11px', color: '#666' }}>
                        <strong style={{ color: '#888' }}>Tips:</strong> 
                        {' '}Hover over any element for more details • 
                        {' '}Press ESC to exit link mode • 
                        {' '}Critical path activities have a red glow • 
                        {' '}Use "+ WBS" to add new Work Breakdown Structure elements •
                        {' '}The metrics panel on the right shows tonnage, footage, and progress
                      </span>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Baseline Controls */}
              <div className="baseline-controls">
                <span className="baseline-label" title="Baselines are snapshots of your schedule used to track variance over time">Baseline:</span>
                <select 
                  className="baseline-select"
                  value={activeBaseline || ''}
                  onChange={(e) => setActiveBaseline(e.target.value ? parseInt(e.target.value) : null)}
                  title="Select a baseline to compare current schedule against"
                >
                  <option value="">No Baseline Selected</option>
                  {baselines.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({new Date(b.createdAt).toLocaleDateString()})
                    </option>
                  ))}
                </select>
                <button 
                  className="baseline-btn primary"
                  onClick={() => setShowBaselineModal(true)}
                  title="Save current schedule as a new baseline snapshot"
                >
                  <Plus size={14} />
                  Save Baseline
                </button>
                {activeBaseline && (
                  <>
                    <button 
                      className="baseline-btn"
                      onClick={() => restoreFromBaseline(activeBaseline)}
                      title="Restore current schedule from this baseline"
                    >
                      <RotateCcw size={14} />
                      Restore
                    </button>
                    <button 
                      className="baseline-btn danger"
                      onClick={() => deleteBaseline(activeBaseline)}
                      title="Delete the currently selected baseline"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
                <div className="baseline-toggle" title="Toggle visibility of baseline bars in the Gantt chart">
                  <input 
                    type="checkbox" 
                    id="showBaseline" 
                    checked={showBaselineInGantt}
                    onChange={(e) => setShowBaselineInGantt(e.target.checked)}
                  />
                  <label htmlFor="showBaseline">Show baseline in Gantt</label>
                </div>
              </div>

              {/* Baseline Summary (when baseline is selected) */}
              {activeBaseline && (() => {
                const baseline = baselines.find(b => b.id === activeBaseline);
                if (!baseline) return null;
                
                let totalStartVariance = 0;
                let totalEndVariance = 0;
                let activitiesDelayed = 0;
                let activitiesAhead = 0;
                let activitiesOnTrack = 0;
                
                activities.forEach(a => {
                  const variance = getBaselineVariance(a);
                  if (variance) {
                    totalStartVariance += variance.startVariance;
                    totalEndVariance += variance.endVariance;
                    if (variance.endVariance > 2) activitiesDelayed++;
                    else if (variance.endVariance < -2) activitiesAhead++;
                    else activitiesOnTrack++;
                  }
                });
                
                const avgStartVariance = activities.length > 0 ? totalStartVariance / activities.length : 0;
                const avgEndVariance = activities.length > 0 ? totalEndVariance / activities.length : 0;
                
                return (
                  <div className="baseline-summary">
                    <div className="baseline-summary-item" title="Average days activities started late vs baseline (positive = late)">
                      <div className="label">Avg Start Variance</div>
                      <div className={`value ${avgStartVariance > 1 ? 'negative' : avgStartVariance < -1 ? 'positive' : 'neutral'}`}>
                        {avgStartVariance > 0 ? '+' : ''}{avgStartVariance.toFixed(1)}d
                      </div>
                    </div>
                    <div className="baseline-summary-item" title="Average days activities finishing late vs baseline (positive = late)">
                      <div className="label">Avg End Variance</div>
                      <div className={`value ${avgEndVariance > 1 ? 'negative' : avgEndVariance < -1 ? 'positive' : 'neutral'}`}>
                        {avgEndVariance > 0 ? '+' : ''}{avgEndVariance.toFixed(1)}d
                      </div>
                    </div>
                    <div className="baseline-summary-item" title="Activities finishing more than 2 days late">
                      <div className="label">Delayed</div>
                      <div className={`value ${activitiesDelayed > 0 ? 'negative' : 'neutral'}`}>
                        {activitiesDelayed}
                      </div>
                    </div>
                    <div className="baseline-summary-item" title="Activities finishing more than 2 days early">
                      <div className="label">Ahead</div>
                      <div className={`value ${activitiesAhead > 0 ? 'positive' : 'neutral'}`}>
                        {activitiesAhead}
                      </div>
                    </div>
                  </div>
                );
              })()}
              
              {/* WBS Roll-up Summary Panel (when WBS grouping is active) */}
              {ganttGroupBy === 'wbs' && (
                <div className="wbs-rollup-panel">
                  <div className="wbs-rollup-header">
                    <div className="wbs-rollup-title">
                      <Layers size={18} />
                      WBS Hierarchical Roll-up Summary
                    </div>
                    <button
                      className="baseline-btn primary"
                      onClick={() => {
                        setEditingWbs(null);
                        setWbsForm({ code: '', name: '', parentId: null, color: '#f59e0b' });
                        setShowWbsModal(true);
                      }}
                      style={{ padding: '4px 10px', fontSize: '11px' }}
                      title="Add new WBS element"
                    >
                      <Plus size={12} />
                      Add WBS
                    </button>
                  </div>
                  
                  {/* Roll-up Totals */}
                  {(() => {
                    const totalRollup = {
                      activities: activities.filter(a => activityWbsAssignments[a.id]).length,
                      unassigned: activities.filter(a => !activityWbsAssignments[a.id]).length,
                      plannedTonnes: activities.reduce((sum, a) => sum + (a.tonnes || 0), 0),
                      actualTonnes: activities.reduce((sum, a) => sum + (a.actualTonnes || 0), 0),
                      plannedFootage: activities.reduce((sum, a) => sum + (a.footage || 0), 0),
                      actualFootage: activities.reduce((sum, a) => sum + (a.actualFootage || 0), 0),
                      totalDuration: activities.reduce((sum, a) => sum + (a.duration || 0), 0),
                      weightedProgress: activities.reduce((sum, a) => sum + (a.progress || 0) * (a.duration || 1), 0)
                    };
                    const overallProgress = totalRollup.totalDuration > 0 
                      ? Math.round(totalRollup.weightedProgress / totalRollup.totalDuration) 
                      : 0;
                    const tonnesVar = totalRollup.plannedTonnes > 0 
                      ? Math.round((totalRollup.actualTonnes - totalRollup.plannedTonnes) / totalRollup.plannedTonnes * 100) 
                      : 0;
                    const footageVar = totalRollup.plannedFootage > 0 
                      ? Math.round((totalRollup.actualFootage - totalRollup.plannedFootage) / totalRollup.plannedFootage * 100) 
                      : 0;
                    
                    return (
                      <div className="wbs-rollup-totals">
                        <div className="wbs-rollup-total-card">
                          <div className="label">Activities</div>
                          <div className="value">{totalRollup.activities}</div>
                          <div className="subvalue">{totalRollup.unassigned} unassigned</div>
                        </div>
                        <div className="wbs-rollup-total-card">
                          <div className="label">Planned Tonnes</div>
                          <div className="value">{(totalRollup.plannedTonnes / 1000).toFixed(1)}k</div>
                          <div className={`variance ${tonnesVar >= 0 ? 'variance-positive' : 'variance-negative'}`}>
                            Actual: {(totalRollup.actualTonnes / 1000).toFixed(1)}k ({tonnesVar >= 0 ? '+' : ''}{tonnesVar}%)
                          </div>
                        </div>
                        <div className="wbs-rollup-total-card">
                          <div className="label">Planned Footage</div>
                          <div className="value">{totalRollup.plannedFootage}m</div>
                          <div className={`variance ${footageVar >= 0 ? 'variance-positive' : 'variance-negative'}`}>
                            Actual: {totalRollup.actualFootage}m ({footageVar >= 0 ? '+' : ''}{footageVar}%)
                          </div>
                        </div>
                        <div className="wbs-rollup-total-card">
                          <div className="label">Work Days</div>
                          <div className="value">{totalRollup.totalDuration}</div>
                          <div className="subvalue">sum of durations</div>
                        </div>
                        <div className="wbs-rollup-total-card">
                          <div className="label">Overall Progress</div>
                          <div className="value" style={{ color: overallProgress >= 75 ? '#10b981' : overallProgress >= 50 ? '#f59e0b' : '#ef4444' }}>
                            {overallProgress}%
                          </div>
                          <div className="subvalue">weighted by duration</div>
                        </div>
                      </div>
                    );
                  })()}
                  
                  {/* Hierarchical Roll-up Table */}
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    <table className="wbs-rollup-table">
                      <thead>
                        <tr>
                          <th style={{ width: '22%' }}>WBS Element</th>
                          <th className="numeric" style={{ width: '6%' }}>Acts</th>
                          <th className="numeric" style={{ width: '11%' }}>Plan Tonnes</th>
                          <th className="numeric" style={{ width: '11%' }}>Actual Tonnes</th>
                          <th className="numeric" style={{ width: '9%' }}>Plan m</th>
                          <th className="numeric" style={{ width: '9%' }}>Actual m</th>
                          <th className="numeric" style={{ width: '7%' }}>Days</th>
                          <th style={{ width: '14%' }}>Progress</th>
                          <th style={{ width: '11%' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedWbsElements.map(wbs => {
                          const rollup = getWbsRollup(wbs.id);
                          if (!rollup) return null;
                          
                          const { direct, rollup: totals } = rollup;
                          const hasChildren = getWbsChildren(wbs.id).length > 0;
                          const progressClass = totals.progress >= 75 ? 'high' : totals.progress >= 50 ? 'medium' : 'low';
                          
                          return (
                            <tr key={wbs.id} className={`level-${wbs.depth}`}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: wbs.color, flexShrink: 0 }}></div>
                                  <span className="wbs-code">{wbs.code}</span>
                                  <span>{wbs.name}</span>
                                  {hasChildren && (
                                    <span style={{ fontSize: '9px', color: '#666', marginLeft: '4px' }}>
                                      (↳ {totals.childWbsCount} children)
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="numeric">
                                {totals.activityCount}
                                {direct.activityCount !== totals.activityCount && (
                                  <span style={{ color: '#666', fontSize: '9px' }}> ({direct.activityCount})</span>
                                )}
                              </td>
                              <td className="numeric">
                                {totals.plannedTonnes > 0 ? (totals.plannedTonnes / 1000).toFixed(1) + 'k' : '-'}
                              </td>
                              <td className="numeric">
                                <span className={totals.tonnesVariance >= 0 ? 'variance-positive' : 'variance-negative'}>
                                  {totals.actualTonnes > 0 ? (totals.actualTonnes / 1000).toFixed(1) + 'k' : '-'}
                                </span>
                                {totals.plannedTonnes > 0 && totals.actualTonnes > 0 && (
                                  <span style={{ fontSize: '9px', marginLeft: '4px' }} className={totals.tonnesVariance >= 0 ? 'variance-positive' : 'variance-negative'}>
                                    ({totals.tonnesVariance >= 0 ? '+' : ''}{totals.tonnesVariance}%)
                                  </span>
                                )}
                              </td>
                              <td className="numeric">
                                {totals.plannedFootage > 0 ? totals.plannedFootage : '-'}
                              </td>
                              <td className="numeric">
                                <span className={totals.footageVariance >= 0 ? 'variance-positive' : 'variance-negative'}>
                                  {totals.actualFootage > 0 ? totals.actualFootage : '-'}
                                </span>
                              </td>
                              <td className="numeric">
                                {totals.totalDuration}
                              </td>
                              <td>
                                <div className="progress-cell">
                                  <div className="progress-bar-mini">
                                    <div className={`fill ${progressClass}`} style={{ width: `${totals.progress}%` }}></div>
                                  </div>
                                  <span style={{ minWidth: '32px' }}>{totals.progress}%</span>
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  <button
                                    className="resource-action-btn"
                                    onClick={() => openEditWbs(wbs)}
                                    title="Edit WBS element"
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                  <button
                                    className="resource-action-btn danger"
                                    onClick={() => deleteWbs(wbs.id)}
                                    title="Delete WBS element"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {/* Unassigned row */}
                        {(() => {
                          const unassigned = activities.filter(a => !activityWbsAssignments[a.id]);
                          if (unassigned.length === 0) return null;
                          
                          const plannedTonnes = unassigned.reduce((sum, a) => sum + (a.tonnes || 0), 0);
                          const actualTonnes = unassigned.reduce((sum, a) => sum + (a.actualTonnes || 0), 0);
                          const plannedFootage = unassigned.reduce((sum, a) => sum + (a.footage || 0), 0);
                          const actualFootage = unassigned.reduce((sum, a) => sum + (a.actualFootage || 0), 0);
                          const totalDuration = unassigned.reduce((sum, a) => sum + (a.duration || 0), 0);
                          const weightedProgress = unassigned.reduce((sum, a) => sum + (a.progress || 0) * (a.duration || 1), 0);
                          const progress = totalDuration > 0 ? Math.round(weightedProgress / totalDuration) : 0;
                          const progressClass = progress >= 75 ? 'high' : progress >= 50 ? 'medium' : 'low';
                          
                          return (
                            <tr className="level-0" style={{ background: 'rgba(239, 68, 68, 0.1)' }}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#666', flexShrink: 0 }}></div>
                                  <span className="wbs-code">-</span>
                                  <span style={{ color: '#ef4444' }}>⚠ Unassigned</span>
                                </div>
                              </td>
                              <td className="numeric">{unassigned.length}</td>
                              <td className="numeric">{plannedTonnes > 0 ? (plannedTonnes / 1000).toFixed(1) + 'k' : '-'}</td>
                              <td className="numeric">{actualTonnes > 0 ? (actualTonnes / 1000).toFixed(1) + 'k' : '-'}</td>
                              <td className="numeric">{plannedFootage > 0 ? plannedFootage : '-'}</td>
                              <td className="numeric">{actualFootage > 0 ? actualFootage : '-'}</td>
                              <td className="numeric">{totalDuration}</td>
                              <td>
                                <div className="progress-cell">
                                  <div className="progress-bar-mini">
                                    <div className={`fill ${progressClass}`} style={{ width: `${progress}%` }}></div>
                                  </div>
                                  <span style={{ minWidth: '32px' }}>{progress}%</span>
                                </div>
                              </td>
                              <td></td>
                            </tr>
                          );
                        })()}
                      </tbody>
                    </table>
                  </div>
                  
                  {wbsElements.length === 0 && (
                    <div style={{ padding: '32px', textAlign: 'center', color: '#666', fontSize: '12px' }}>
                      No WBS elements defined. Click "Add WBS" to create your first element.
                    </div>
                  )}
                </div>
              )}
              
              {/* Exclusion Constraint Violations Panel */}
              {exclusionViolations.length > 0 && (
                <div className="exclusion-panel">
                  <div className="exclusion-header">
                    <div className="exclusion-title">
                      <AlertTriangle size={18} />
                      Exclusion Constraint Violations ({exclusionViolations.length})
                    </div>
                    <button
                      className="baseline-btn"
                      onClick={() => {
                        setEditingExclusion(null);
                        setExclusionForm({ activityA: '', activityB: '', reason: '', minGapDays: 0 });
                        setShowExclusionModal(true);
                      }}
                      style={{ padding: '4px 10px', fontSize: '11px' }}
                    >
                      Manage Constraints
                    </button>
                  </div>
                  <div className="exclusion-list">
                    {exclusionViolations.map((violation, idx) => (
                      <div 
                        key={idx} 
                        className={`exclusion-item ${violation.severity === 'critical' ? 'violated' : 'warning'}`}
                      >
                        <div className="exclusion-activities">
                          <div className="exclusion-pair">
                            <span className="exclusion-activity-name" title={violation.activityA.name}>
                              {violation.activityA.name}
                            </span>
                            <span className="exclusion-separator">⚡</span>
                            <span className="exclusion-activity-name" title={violation.activityB.name}>
                              {violation.activityB.name}
                            </span>
                          </div>
                          <div className="exclusion-reason">
                            {violation.constraint.reason}
                            {violation.constraint.minGapDays > 0 && (
                              <span className="exclusion-gap">
                                Required gap: {violation.constraint.minGapDays}d | Actual: {violation.actualGap}d
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="exclusion-status">
                          <span className={`exclusion-badge ${violation.severity === 'critical' ? 'violated' : 'warning'}`}>
                            {violation.severity === 'critical' ? '⚠ OVERLAPPING' : '⚠ GAP TOO SHORT'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="gantt-with-metrics">
                {/* Main Gantt Area */}
                <div className="gantt-main">
                  <div className="gantt-body" style={{ position: 'relative', overflow: 'auto' }}>
                    {/* Timeline Header */}
                    <div className="gantt-timeline-header">
                      {/* Primary Row (Months/Years) */}
                      <div className="gantt-timeline-row primary">
                        <div className="gantt-timeline-label-spacer">
                          {timelineScale === 'years' ? 'Quarter' : 'Period'}
                        </div>
                        <div className="gantt-timeline-cells">
                          {timelineData.primary.map((cell, idx) => (
                        <div 
                          key={idx}
                          className="gantt-timeline-cell primary-cell"
                          style={{ width: `${cell.width}px`, minWidth: `${cell.width}px` }}
                        >
                          {cell.label}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Secondary Row (Days/Weeks) */}
                  <div className="gantt-timeline-row secondary">
                    <div className="gantt-timeline-label-spacer">
                      {timelineScale === 'shifts' ? 'Shift' : 
                       timelineScale === 'days' ? 'Day' : 
                       timelineScale === 'weeks' ? 'Week' :
                       timelineScale === 'months' ? 'Month' : 'Year'}
                    </div>
                    <div className="gantt-timeline-cells">
                      {timelineData.secondary.map((cell, idx) => (
                        <div 
                          key={idx}
                          className={`gantt-timeline-cell ${cell.isWeekend ? 'weekend' : ''} ${cell.isDay === false ? 'night-shift' : ''}`}
                          style={{ width: `${cell.width}px`, minWidth: `${cell.width}px` }}
                        >
                          {cell.label}
                          {cell.sublabel && <span className="sublabel">{cell.sublabel}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
                {/* Grid Lines */}
                <div className="gantt-grid-lines">
                  {timelineData.secondary.map((cell, idx) => (
                    <div 
                      key={idx}
                      className={`gantt-grid-line ${idx % (timelineScale === 'weeks' ? 4 : timelineScale === 'months' ? 3 : 7) === 0 ? 'major' : ''}`}
                      style={{ left: `${cell.position}px` }}
                    />
                  ))}
                </div>
                
                {/* Activity Rows */}
                <div style={{ position: 'relative', paddingTop: '8px' }}>
                  {/* SVG for dependency lines */}
                  <svg className="gantt-dependencies" style={{ position: 'absolute', top: 8, left: 0, width: '2000px', height: `${filteredActivities.length * 48 + 40}px`, overflow: 'visible' }}>
                    {getDependencyLines.map(line => {
                      // Create a path that goes: right from source, down/up, then horizontal into target
                      const cornerRadius = 8;
                      
                      // Determine if going down or up
                      const goingDown = line.toY > line.fromY;
                      const verticalDist = Math.abs(line.toY - line.fromY);
                      const horizontalDist = line.toX - line.fromX;
                      
                      let path;
                      let midPointX, midPointY;
                      
                      if (verticalDist < 5) {
                        // Nearly horizontal - straight line
                        path = `M ${line.fromX} ${line.fromY} L ${line.toX - 8} ${line.toY}`;
                        midPointX = (line.fromX + line.toX) / 2;
                        midPointY = line.fromY;
                      } else if (horizontalDist > 60) {
                        // Enough space for nice corners - orthogonal routing
                        const turnX = line.fromX + 25;
                        
                        if (goingDown) {
                          path = `M ${line.fromX} ${line.fromY} 
                                  L ${turnX - cornerRadius} ${line.fromY}
                                  Q ${turnX} ${line.fromY} ${turnX} ${line.fromY + cornerRadius}
                                  L ${turnX} ${line.toY - cornerRadius}
                                  Q ${turnX} ${line.toY} ${turnX + cornerRadius} ${line.toY}
                                  L ${line.toX - 8} ${line.toY}`;
                        } else {
                          path = `M ${line.fromX} ${line.fromY} 
                                  L ${turnX - cornerRadius} ${line.fromY}
                                  Q ${turnX} ${line.fromY} ${turnX} ${line.fromY - cornerRadius}
                                  L ${turnX} ${line.toY + cornerRadius}
                                  Q ${turnX} ${line.toY} ${turnX + cornerRadius} ${line.toY}
                                  L ${line.toX - 8} ${line.toY}`;
                        }
                        midPointX = turnX;
                        midPointY = (line.fromY + line.toY) / 2;
                      } else {
                        // Tight space - simple curve
                        path = `M ${line.fromX} ${line.fromY} 
                                C ${line.fromX + 30} ${line.fromY}, 
                                  ${line.toX - 30} ${line.toY}, 
                                  ${line.toX - 8} ${line.toY}`;
                        midPointX = (line.fromX + line.toX) / 2;
                        midPointY = (line.fromY + line.toY) / 2;
                      }
                      
                      // Arrow pointing right (horizontal)
                      const arrowSize = 6;
                      const arrowX = line.toX - 2;
                      const arrowY = line.toY;
                      
                      const fromActivity = activities.find(a => a.id === line.fromId);
                      const toActivity = activities.find(a => a.id === line.toId);
                      
                      const handleDeleteClick = (e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        // Direct delete without confirm for now
                        removeDependencyLink(line.fromId, line.toId);
                      };
                      
                      return (
                        <g key={line.id} className="dependency-group">
                          <title>{`Dependency: ${fromActivity?.name || 'Unknown'} → ${toActivity?.name || 'Unknown'}\nClick ✕ to remove`}</title>
                          {/* Visible line */}
                          <path
                            d={path}
                            className="dependency-line"
                            style={{ pointerEvents: 'none' }}
                          />
                          {/* Arrow head - horizontal pointing right */}
                          <polygon
                            points={`${arrowX - arrowSize},${arrowY - arrowSize/1.5} ${arrowX},${arrowY} ${arrowX - arrowSize},${arrowY + arrowSize/1.5}`}
                            className="dependency-arrow"
                            style={{ pointerEvents: 'none' }}
                          />
                          {/* Invisible wider path for easier clicking */}
                          <path
                            d={path}
                            fill="none"
                            stroke="transparent"
                            strokeWidth="20"
                            style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                            onClick={handleDeleteClick}
                          />
                          {/* Delete button - appears on hover */}
                          <g 
                            className="dependency-delete-btn"
                            style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                            onClick={handleDeleteClick}
                          >
                            <circle
                              cx={midPointX}
                              cy={midPointY}
                              r="12"
                              fill="#1a1a2e"
                              stroke="#ef4444"
                              strokeWidth="2"
                              style={{ pointerEvents: 'auto' }}
                            />
                            <line
                              x1={midPointX - 4}
                              y1={midPointY - 4}
                              x2={midPointX + 4}
                              y2={midPointY + 4}
                              stroke="#ef4444"
                              strokeWidth="2"
                              strokeLinecap="round"
                              style={{ pointerEvents: 'none' }}
                            />
                            <line
                              x1={midPointX + 4}
                              y1={midPointY - 4}
                              x2={midPointX - 4}
                              y2={midPointY + 4}
                              stroke="#ef4444"
                              strokeWidth="2"
                              strokeLinecap="round"
                              style={{ pointerEvents: 'none' }}
                            />
                          </g>
                        </g>
                      );
                    })}
                  </svg>
                  
                  {/* Render activities */}
                  {filteredActivities.map(activity => {
                    const startDate = parseDate(activity.startDate);
                    const projectStart = parseDate('2024-01-01');
                    const daysFromStart = daysBetween(projectStart, startDate);
                    const scaleFactor = ganttScale === 'week' ? 10 : ganttScale === 'month' ? 3 : 1;
                    const left = daysFromStart * scaleFactor;
                    const calendarDuration = getCalendarDuration(activity);
                    const totalWidth = calendarDuration * scaleFactor;
                    const segments = getActivitySegments(activity, scaleFactor);
                    const isCritical = criticalActivities.includes(activity.id);
                    const isDragging = draggingActivity === activity.id;
                    const isLinkSource = linkingFrom === activity.id;
                    const hasBreaks = (activity.breaks || []).length > 0;
                    const activityWbs = activityWbsAssignments[activity.id] ? getWbsElement(activityWbsAssignments[activity.id]) : null;
                    
                    return (
                      <div key={activity.id} className="gantt-row">
                        <div className="gantt-label">
                          {isCritical && <AlertTriangle size={14} color="#ef4444" />}
                          <span className="gantt-label-text" title={activity.name}>{activity.name}</span>
                          {activity.dependencies.length > 0 && (
                            <span style={{ fontSize: 10, color: '#666', marginLeft: 4 }}>
                              ({activity.dependencies.length} dep)
                            </span>
                          )}
                          {hasBreaks && (
                            <span style={{ fontSize: 10, color: '#ef4444', marginLeft: 4 }}>
                              ⏸
                            </span>
                          )}
                          {activityWbs && (
                            <span 
                              className="wbs-badge"
                              style={{ background: `${activityWbs.color}22`, color: activityWbs.color, marginLeft: 4 }}
                              title={`WBS: ${activityWbs.code} ${activityWbs.name}`}
                            >
                              {activityWbs.code}
                            </span>
                          )}
                          {activeBaseline && (() => {
                            const variance = getBaselineVariance(activity);
                            if (!variance) return null;
                            if (Math.abs(variance.endVariance) <= 2) return null;
                            return (
                              <span 
                                style={{ 
                                  fontSize: 9, 
                                  marginLeft: 4, 
                                  padding: '1px 4px', 
                                  borderRadius: '4px',
                                  background: variance.endVariance > 0 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                                  color: variance.endVariance > 0 ? '#ef4444' : '#10b981'
                                }}
                                title={`Schedule variance: ${variance.endVariance > 0 ? '+' : ''}${variance.endVariance} days`}
                              >
                                {variance.endVariance > 0 ? '+' : ''}{variance.endVariance}d
                              </span>
                            );
                          })()}
                          {getActivityConflicts(activity.id).length > 0 && (
                            <span 
                              style={{ 
                                fontSize: 9, 
                                marginLeft: 4, 
                                padding: '1px 4px', 
                                borderRadius: '4px',
                                background: 'rgba(239, 68, 68, 0.2)',
                                color: '#ef4444'
                              }}
                              title={`Resource conflict: ${getActivityConflicts(activity.id).map(c => c.resource.name).filter((v, i, a) => a.indexOf(v) === i).join(', ')}`}
                            >
                              ⚠ conflict
                            </span>
                          )}
                        </div>
                        <div className="gantt-timeline">
                          {/* Multiple Baseline Overlay bars */}
                          {showBaselineInGantt && overlayBaselines.map((baselineId, overlayIndex) => {
                            const baselineActivity = getOverlayBaselineActivity(activity.id, baselineId);
                            if (!baselineActivity) return null;
                            
                            const baseline = baselines.find(b => b.id === baselineId);
                            const colorScheme = baselineColors[overlayIndex % baselineColors.length];
                            
                            const baselineStart = parseDate(baselineActivity.startDate);
                            const baselineDaysFromStart = daysBetween(projectStart, baselineStart);
                            const baselineCalendarDuration = baselineActivity.duration + (baselineActivity.breaks || []).reduce((sum, b) => sum + b.duration, 0);
                            const baselineLeft = baselineDaysFromStart * scaleFactor;
                            const baselineWidth = baselineCalendarDuration * scaleFactor;
                            
                            // Calculate variance vs current
                            const currentStart = parseDate(activity.startDate);
                            const currentEnd = addDays(currentStart, getCalendarDuration(activity));
                            const baselineEnd = addDays(baselineStart, baselineCalendarDuration);
                            const endVariance = daysBetween(baselineEnd, currentEnd);
                            
                            return (
                              <div 
                                key={`overlay-${baselineId}`}
                                className="gantt-baseline-bar overlay"
                                style={{ 
                                  left: `${baselineLeft}px`, 
                                  width: `${Math.max(baselineWidth, 20)}px`,
                                  bottom: `${-4 - (overlayIndex * 6)}px`,
                                  background: colorScheme.fill,
                                  borderColor: colorScheme.stroke,
                                  zIndex: 5 - overlayIndex
                                }}
                                title={`${baseline?.name || 'Baseline'}: ${baselineActivity.startDate} to ${formatDate(baselineEnd)}\nDuration: ${baselineActivity.duration} days\nVariance: ${endVariance > 0 ? '+' : ''}${endVariance} days`}
                              />
                            );
                          })}
                          
                          {/* Primary Baseline bar (from dropdown selection) */}
                          {showBaselineInGantt && activeBaseline && !overlayBaselines.includes(activeBaseline) && (() => {
                            const baselineActivity = getBaselineActivity(activity.id);
                            if (!baselineActivity) return null;
                            
                            const baselineStart = parseDate(baselineActivity.startDate);
                            const baselineDaysFromStart = daysBetween(projectStart, baselineStart);
                            const baselineCalendarDuration = baselineActivity.duration + (baselineActivity.breaks || []).reduce((sum, b) => sum + b.duration, 0);
                            const baselineLeft = baselineDaysFromStart * scaleFactor;
                            const baselineWidth = baselineCalendarDuration * scaleFactor;
                            
                            const variance = getBaselineVariance(activity);
                            const varianceClass = variance && variance.endVariance > 2 ? 'delayed' : variance && variance.endVariance < -2 ? 'ahead' : '';
                            
                            return (
                              <div 
                                className={`gantt-baseline-bar ${varianceClass}`}
                                style={{ 
                                  left: `${baselineLeft}px`, 
                                  width: `${Math.max(baselineWidth, 20)}px`
                                }}
                                title={`Baseline: ${baselineActivity.startDate} to ${formatDate(addDays(baselineStart, baselineCalendarDuration))}\nPlanned Duration: ${baselineActivity.duration} days${variance ? `\nVariance: ${variance.endVariance > 0 ? '+' : ''}${variance.endVariance} days` : ''}`}
                              />
                            );
                          })()}
                          
                          {/* Container for all segments */}
                          <div 
                            className="gantt-bar-container"
                            style={{ left: `${left}px`, width: `${Math.max(totalWidth, 40)}px` }}
                            onMouseEnter={() => handleActivityMouseEnter(activity.id)}
                            onMouseLeave={handleActivityMouseLeave}
                          >
                            {segments.map((segment, idx) => (
                              segment.type === 'work' ? (
                                <div
                                  key={`work-${idx}`}
                                  className={`gantt-bar-segment work ${activity.type} ${isCritical ? 'critical' : ''} ${isDragging ? 'dragging' : ''} ${isLinkSource ? 'link-source' : ''} ${isLinkMode && !isLinkSource ? 'link-target' : ''}`}
                                  style={{ 
                                    left: `${segment.left}px`, 
                                    width: `${Math.max(segment.width, 20)}px`,
                                    cursor: isLinkMode ? 'crosshair' : 'grab'
                                  }}
                                  onMouseDown={(e) => handleGanttMouseDown(e, activity)}
                                  title={isLinkMode 
                                    ? (linkingFrom ? `Click to link from "${activities.find(a => a.id === linkingFrom)?.name}"` : 'Click to start link') 
                                    : `${activity.name}\nStart: ${activity.startDate}\nWork Duration: ${activity.duration} days\nCalendar Duration: ${calendarDuration} days\nProgress: ${activity.progress}%\nDrag to reschedule\nRight-click to add break`}
                                >
                                  <div className="gantt-bar-progress" style={{ width: `${activity.progress}%`, position: 'absolute', left: 0, top: 0, bottom: 0, background: 'rgba(0,0,0,0.2)', borderRadius: '6px 0 0 6px' }} />
                                  <span style={{ position: 'relative', zIndex: 2, padding: '0 4px' }}>
                                    {segment.width > 60 && activity.name.split(' - ')[1]?.substring(0, 10)}
                                  </span>
                                </div>
                              ) : (
                                <div
                                  key={`break-${idx}`}
                                  className="gantt-bar-segment break"
                                  style={{ 
                                    left: `${segment.left}px`, 
                                    width: `${Math.max(segment.width, 15)}px`
                                  }}
                                  title={`Break: ${segment.reason}\nDuration: ${segment.duration} days\nClick to remove`}
                                  onClick={() => removeBreakFromActivity(activity.id, segment.breakId)}
                                >
                                  {segment.width > 30 && <span className="break-label">⏸</span>}
                                </div>
                              )
                            ))}
                            
                            {/* Link handle on the last segment */}
                            {!isLinkMode && (
                              <div 
                                className="gantt-bar-handle"
                                style={{ 
                                  position: 'absolute',
                                  right: '-6px',
                                  top: '50%',
                                  transform: 'translateY(-50%)',
                                  width: '12px',
                                  height: '12px',
                                  background: '#fff',
                                  border: '2px solid #f59e0b',
                                  borderRadius: '50%',
                                  cursor: 'pointer',
                                  opacity: showActionsForActivity === activity.id ? 1 : 0,
                                  transition: 'opacity 0.2s',
                                  zIndex: 10
                                }}
                                title="Drag to create link"
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  setIsLinkMode(true);
                                  setLinkingFrom(activity.id);
                                }}
                              />
                            )}
                            
                            {/* Add Break button */}
                            {showActionsForActivity === activity.id && !isLinkMode && (
                              <button
                                className="gantt-bar-action-btn break-btn"
                                style={{
                                  position: 'absolute',
                                  right: '-32px',
                                  top: '50%',
                                  transform: 'translateY(-50%)',
                                  width: '26px',
                                  height: '26px',
                                  borderRadius: '6px',
                                  border: '1px solid rgba(245, 158, 11, 0.3)',
                                  background: 'rgba(30, 30, 45, 0.95)',
                                  color: '#f59e0b',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '14px',
                                  zIndex: 20,
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                                }}
                                onMouseEnter={() => {
                                  if (actionsTimeoutRef.current) {
                                    clearTimeout(actionsTimeoutRef.current);
                                  }
                                  setShowActionsForActivity(activity.id);
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (actionsTimeoutRef.current) {
                                    clearTimeout(actionsTimeoutRef.current);
                                  }
                                  openBreakModal(activity.id);
                                }}
                                title="Add break/interruption to this activity"
                              >
                                ✂
                              </button>
                            )}
                            
                            {/* Resource Conflict Indicator */}
                            {getActivityConflicts(activity.id).length > 0 && (
                              <div 
                                className="gantt-conflict-indicator"
                                title={`Resource conflict: ${getActivityConflicts(activity.id).map(c => c.resource.name).filter((v, i, a) => a.indexOf(v) === i).join(', ')} over-allocated`}
                              >
                                !
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
                </div>
                
                {/* Metrics Panel */}
                <div className="gantt-metrics-panel">
                  <div className="gantt-metrics-header">
                    <div className="gantt-metrics-header-row">
                      <div className="gantt-metrics-col duration" title="Working days duration">Days</div>
                      <div className="gantt-metrics-col tonnes" title="Planned tonnes">Plan t</div>
                      <div className="gantt-metrics-col actual-tonnes" title="Actual tonnes achieved">Act t</div>
                      <div className="gantt-metrics-col footage" title="Planned development meters">Plan m</div>
                      <div className="gantt-metrics-col actual-footage" title="Actual development meters">Act m</div>
                      <div className="gantt-metrics-col progress" title="Completion percentage">Prog</div>
                      <div className="gantt-metrics-col resources" title="Assigned crew and equipment" style={{ width: '80px' }}>Resources</div>
                      {activeBaseline && <div className="gantt-metrics-col variance" title="Schedule variance vs baseline (days late/early)" style={{ width: '55px' }}>Var</div>}
                      <div className="gantt-metrics-col comment">Comments</div>
                    </div>
                  </div>
                  <div className="gantt-metrics-body">
                    {/* Spacer for timeline header alignment */}
                    <div style={{ height: '56px' }}></div>
                    
                    {filteredActivities.map(activity => {
                      const plannedTonnes = activity.tonnes || 0;
                      const actualTonnes = activity.actualTonnes || 0;
                      const plannedFootage = activity.footage || 0;
                      const actualFootage = activity.actualFootage || 0;
                      const tonnesVariance = plannedTonnes > 0 ? ((actualTonnes - plannedTonnes) / plannedTonnes * 100) : 0;
                      const footageVariance = plannedFootage > 0 ? ((actualFootage - plannedFootage) / plannedFootage * 100) : 0;
                      const baselineVar = activeBaseline ? getBaselineVariance(activity) : null;
                      
                      return (
                        <div key={activity.id} className="gantt-metrics-row">
                          <div className="gantt-metrics-col duration">
                            {activity.duration}
                          </div>
                          <div className="gantt-metrics-col tonnes">
                            {plannedTonnes > 0 ? (plannedTonnes / 1000).toFixed(1) + 'k' : '-'}
                          </div>
                          <div className="gantt-metrics-col actual-tonnes">
                            <span className={`${tonnesVariance >= 0 ? 'actual ahead' : 'actual behind'}`} style={{ color: plannedTonnes === 0 ? '#666' : undefined }}>
                              {actualTonnes > 0 ? (actualTonnes / 1000).toFixed(1) + 'k' : '-'}
                            </span>
                          </div>
                          <div className="gantt-metrics-col footage">
                            {plannedFootage > 0 ? plannedFootage : '-'}
                          </div>
                          <div className="gantt-metrics-col actual-footage">
                            <span className={`${footageVariance >= 0 ? 'actual ahead' : 'actual behind'}`} style={{ color: plannedFootage === 0 ? '#666' : undefined }}>
                              {actualFootage > 0 ? actualFootage : '-'}
                            </span>
                          </div>
                          <div className="gantt-metrics-col progress">
                            <div className="metrics-progress-bar">
                              <div 
                                className={`metrics-progress-fill ${activity.progress === 100 ? 'complete' : activity.progress > 0 ? 'in-progress' : 'not-started'}`}
                                style={{ width: `${activity.progress}%` }}
                              />
                            </div>
                          </div>
                          <div className="gantt-metrics-col resources" style={{ width: '80px' }}>
                            {(() => {
                              const assignments = resourceAssignments[activity.id] || [];
                              if (assignments.length === 0) return <span style={{ color: '#555', fontSize: '10px' }}>-</span>;
                              return (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px' }}>
                                  {assignments.slice(0, 3).map(a => {
                                    const resource = resources.find(r => r.id === a.resourceId);
                                    if (!resource) return null;
                                    const hasConflict = getActivityConflicts(activity.id).some(c => c.resource.id === resource.id);
                                    return (
                                      <span 
                                        key={a.resourceId}
                                        style={{ 
                                          width: '8px', 
                                          height: '8px', 
                                          borderRadius: '50%', 
                                          background: resource.color,
                                          border: hasConflict ? '1px solid #ef4444' : 'none',
                                          display: 'inline-block'
                                        }}
                                        title={`${resource.name}: ${a.quantity} ${resource.unit}${hasConflict ? ' (CONFLICT)' : ''}`}
                                      />
                                    );
                                  })}
                                  {assignments.length > 3 && (
                                    <span style={{ fontSize: '9px', color: '#666' }}>+{assignments.length - 3}</span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          {activeBaseline && (
                            <div className="gantt-metrics-col variance" style={{ width: '55px' }}>
                              {baselineVar ? (
                                <span 
                                  className={`variance-badge ${baselineVar.endVariance > 2 ? 'negative' : baselineVar.endVariance < -2 ? 'positive' : 'neutral'}`}
                                  title={`Start: ${baselineVar.startVariance > 0 ? '+' : ''}${baselineVar.startVariance}d\nEnd: ${baselineVar.endVariance > 0 ? '+' : ''}${baselineVar.endVariance}d\nBaseline: ${baselineVar.baselineStart} to ${baselineVar.baselineEnd}`}
                                >
                                  {baselineVar.endVariance > 0 ? '+' : ''}{baselineVar.endVariance}d
                                </span>
                              ) : (
                                <span style={{ color: '#555', fontSize: '10px' }}>N/A</span>
                              )}
                            </div>
                          )}
                          <div className="gantt-metrics-col comment">
                            <input
                              type="text"
                              className="comment-input"
                              placeholder="Add comment..."
                              title="Add notes or comments for this activity"
                              value={activity.comment || ''}
                              onChange={(e) => {
                                const newComment = e.target.value;
                                setActivities(prev => prev.map(a => 
                                  a.id === activity.id ? { ...a, comment: newComment } : a
                                ));
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Summary Footer */}
                  <div className="gantt-metrics-summary">
                    <div className="metrics-summary-item" title="Total planned tonnes across all displayed activities vs actual tonnes achieved">
                      <div className="label">Total Tonnes</div>
                      <div className="value">{(filteredActivities.reduce((sum, a) => sum + (a.tonnes || 0), 0) / 1000).toFixed(1)}k</div>
                      <div className="subvalue">Actual: {(filteredActivities.reduce((sum, a) => sum + (a.actualTonnes || 0), 0) / 1000).toFixed(1)}k</div>
                    </div>
                    <div className="metrics-summary-item" title="Total planned development meters vs actual meters advanced">
                      <div className="label">Dev Footage</div>
                      <div className="value">{filteredActivities.filter(a => a.type === 'development').reduce((sum, a) => sum + (a.footage || 0), 0)}m</div>
                      <div className="subvalue">Actual: {filteredActivities.filter(a => a.type === 'development').reduce((sum, a) => sum + (a.actualFootage || 0), 0)}m</div>
                    </div>
                    <div className="metrics-summary-item" title="Average completion percentage and count of fully completed activities">
                      <div className="label">Avg Progress</div>
                      <div className="value">{(filteredActivities.reduce((sum, a) => sum + a.progress, 0) / filteredActivities.length).toFixed(0)}%</div>
                      <div className="subvalue">{filteredActivities.filter(a => a.progress === 100).length} of {filteredActivities.length} complete</div>
                    </div>
                    <div className="metrics-summary-item" title="Resource status and conflict count">
                      <div className="label">Resources</div>
                      <div className="value" style={{ color: resourceConflicts.length > 0 ? '#ef4444' : '#10b981' }}>
                        {resourceConflicts.length > 0 ? `${resourceConflicts.length} ⚠️` : '✓ OK'}
                      </div>
                      <div className="subvalue">{resources.length} resources</div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="gantt-legend">
                <div className="gantt-legend-item" title="Development activities: Access drives, declines, raises, ore drives">
                  <div className="legend-color dev"></div>
                  <span>Development</span>
                </div>
                <div className="gantt-legend-item" title="Production activities: Drilling, blasting, mucking, stope extraction">
                  <div className="legend-color prod"></div>
                  <span>Production</span>
                </div>
                <div className="gantt-legend-item" title="Critical path: Activities with zero float - any delay impacts project end date">
                  <div className="legend-color critical"></div>
                  <span>Critical Path</span>
                </div>
                <div className="gantt-legend-item" title="Break/interruption: Scheduled downtime such as equipment maintenance, ventilation, or shutdowns">
                  <div style={{ width: '16px', height: '16px', borderRadius: '4px', background: 'repeating-linear-gradient(45deg, rgba(100,100,120,0.3), rgba(100,100,120,0.3) 2px, rgba(60,60,80,0.3) 2px, rgba(60,60,80,0.3) 4px)', border: '1px dashed rgba(150,150,170,0.5)' }}></div>
                  <span>Break</span>
                </div>
                {(activeBaseline || overlayBaselines.length > 0) && (
                  <div className="gantt-legend-item" title="Baseline bar: Original planned dates from saved baseline snapshot for variance tracking">
                    <div style={{ width: '16px', height: '8px', borderRadius: '4px', background: 'rgba(100,100,120,0.5)', border: '1px dashed rgba(150,150,170,0.5)' }}></div>
                    <span>Baseline</span>
                  </div>
                )}
                {overlayBaselines.length > 0 && (
                  <div className="gantt-legend-item" style={{ gap: '4px' }} title="Multiple baselines shown as overlays with different colors">
                    {overlayBaselines.map((blId, idx) => {
                      const bl = baselines.find(b => b.id === blId);
                      const color = baselineColors[idx % baselineColors.length];
                      return (
                        <div 
                          key={blId}
                          style={{ 
                            width: '12px', 
                            height: '6px', 
                            borderRadius: '2px', 
                            background: color.fill,
                            border: `1px solid ${color.stroke}`
                          }}
                          title={bl?.name || 'Baseline'}
                        />
                      );
                    })}
                    <span style={{ fontSize: '11px' }}>Overlays ({overlayBaselines.length})</span>
                  </div>
                )}
                {resourceConflicts.length > 0 && (
                  <div className="gantt-legend-item" title="Resource over-allocation: Activities require more resources than available capacity">
                    <div style={{ width: '14px', height: '14px', borderRadius: '50%', background: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: '#fff', fontWeight: 'bold' }}>!</div>
                    <span style={{ color: '#ef4444' }}>Conflict ({resourceConflicts.length})</span>
                  </div>
                )}
                <div style={{ marginLeft: 'auto' }} className="gantt-help-text" title="Quick reference for Gantt interactions">
                  {isLinkMode 
                    ? (linkingFrom 
                        ? `Click another task to link from "${activities.find(a => a.id === linkingFrom)?.name}" • ESC to cancel`
                        : 'Click a task to start linking')
                    : 'Drag to reschedule • ○ to link • ✕ to delete link • ✂ to add break'}
                </div>
              </div>
            </div>
          )}

          {/* Activities View */}
          {activeView === 'activities' && (
            <div className="table-container">
              <div className="table-header">
                <div className="chart-title" style={{ marginBottom: 0 }}>
                  <Layers size={20} color="#f59e0b" />
                  Activity Management
                  {hasActiveFilters && (
                    <span className="filter-results-info" style={{ marginLeft: 16, fontWeight: 400 }}>
                      Showing <strong>{filteredActivities.length}</strong> of <strong>{activities.length}</strong> activities
                    </span>
                  )}
                </div>
                <div className="table-actions-header" style={{ gap: '12px' }}>
                  <button 
                    className={`filter-toggle-btn ${showFilters ? 'active' : ''}`}
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <Filter size={14} />
                    {showFilters ? 'Hide Filters' : 'Show Filters'}
                    {hasActiveFilters && <span className="filter-count">{
                      [filterZone !== 'all', filterType !== 'all', filterName, filterLevel !== 'all',
                       filterStartDateFrom, filterStartDateTo, filterDurationMin, filterDurationMax,
                       filterTonnesMin, filterTonnesMax, filterGradeMin, filterGradeMax,
                       filterProgressMin, filterProgressMax, filterCrew !== 'all', filterEquipment !== 'all'
                      ].filter(Boolean).length
                    }</span>}
                  </button>
                  {hasActiveFilters && (
                    <button className="clear-filters-btn" onClick={clearAllFilters}>
                      <X size={14} style={{ marginRight: 4 }} />
                      Clear All
                    </button>
                  )}
                  <button className="btn btn-secondary" onClick={addBlankRow}>
                    <Plus size={16} />
                    Add Row
                  </button>
                </div>
              </div>
              <table className="activities-table">
                <thead>
                  <tr>
                    <th>Activity</th>
                    <th>Type</th>
                    <th>Zone</th>
                    <th>Level</th>
                    <th>Start</th>
                    <th>Duration</th>
                    <th>Tonnes</th>
                    <th>Grade</th>
                    <th>Progress</th>
                    <th>Crew</th>
                    <th>Equipment</th>
                    <th>WBS</th>
                    <th>Actions</th>
                  </tr>
                  {showFilters && (
                    <tr className="filter-row">
                      <td>
                        <input
                          type="text"
                          className="filter-input"
                          placeholder="Filter name..."
                          value={filterName}
                          onChange={(e) => setFilterName(e.target.value)}
                        />
                      </td>
                      <td>
                        <select className="filter-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                          <option value="all">All</option>
                          <option value="development">Dev</option>
                          <option value="production">Prod</option>
                        </select>
                      </td>
                      <td>
                        <select className="filter-select" value={filterZone} onChange={(e) => setFilterZone(e.target.value)}>
                          <option value="all">All</option>
                          <option value="North">North</option>
                          <option value="South">South</option>
                          <option value="East">East</option>
                          <option value="West">West</option>
                        </select>
                      </td>
                      <td>
                        <select className="filter-select" value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                          <option value="all">All</option>
                          {uniqueLevels.map(level => (
                            <option key={level} value={level}>{level}m</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="filter-input-group" style={{ flexDirection: 'column', gap: '2px' }}>
                          <input
                            type="date"
                            className="filter-date-input"
                            value={filterStartDateFrom}
                            onChange={(e) => setFilterStartDateFrom(e.target.value)}
                            title="From date"
                          />
                          <input
                            type="date"
                            className="filter-date-input"
                            value={filterStartDateTo}
                            onChange={(e) => setFilterStartDateTo(e.target.value)}
                            title="To date"
                          />
                        </div>
                      </td>
                      <td>
                        <div className="filter-input-group">
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Min"
                            value={filterDurationMin}
                            onChange={(e) => setFilterDurationMin(e.target.value)}
                            style={{ width: '45%' }}
                          />
                          <span>-</span>
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Max"
                            value={filterDurationMax}
                            onChange={(e) => setFilterDurationMax(e.target.value)}
                            style={{ width: '45%' }}
                          />
                        </div>
                      </td>
                      <td>
                        <div className="filter-input-group">
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Min"
                            value={filterTonnesMin}
                            onChange={(e) => setFilterTonnesMin(e.target.value)}
                            style={{ width: '45%' }}
                          />
                          <span>-</span>
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Max"
                            value={filterTonnesMax}
                            onChange={(e) => setFilterTonnesMax(e.target.value)}
                            style={{ width: '45%' }}
                          />
                        </div>
                      </td>
                      <td>
                        <div className="filter-input-group">
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Min"
                            step="0.1"
                            value={filterGradeMin}
                            onChange={(e) => setFilterGradeMin(e.target.value)}
                            style={{ width: '45%' }}
                          />
                          <span>-</span>
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Max"
                            step="0.1"
                            value={filterGradeMax}
                            onChange={(e) => setFilterGradeMax(e.target.value)}
                            style={{ width: '45%' }}
                          />
                        </div>
                      </td>
                      <td>
                        <div className="filter-input-group">
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Min"
                            min="0"
                            max="100"
                            value={filterProgressMin}
                            onChange={(e) => setFilterProgressMin(e.target.value)}
                            style={{ width: '45%' }}
                          />
                          <span>-</span>
                          <input
                            type="number"
                            className="filter-input"
                            placeholder="Max"
                            min="0"
                            max="100"
                            value={filterProgressMax}
                            onChange={(e) => setFilterProgressMax(e.target.value)}
                            style={{ width: '45%' }}
                          />
                        </div>
                      </td>
                      <td>
                        <select className="filter-select" value={filterCrew} onChange={(e) => setFilterCrew(e.target.value)}>
                          <option value="all">All</option>
                          {uniqueCrews.map(crew => (
                            <option key={crew} value={crew}>{crew}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select className="filter-select" value={filterEquipment} onChange={(e) => setFilterEquipment(e.target.value)}>
                          <option value="all">All</option>
                          {uniqueEquipment.map(equip => (
                            <option key={equip} value={equip}>{equip}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select className="filter-select" value={filterWbs} onChange={(e) => setFilterWbs(e.target.value)}>
                          <option value="all">All</option>
                          {sortedWbsElements.map(wbs => (
                            <option key={wbs.id} value={wbs.id}>{'  '.repeat(wbs.depth)}{wbs.code} {wbs.name}</option>
                          ))}
                        </select>
                      </td>
                      <td></td>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {filteredActivities.map(activity => (
                    <tr key={activity.id}>
                      <td className="editable" style={{ color: '#fff', fontWeight: 500 }}>
                        <EditableCell 
                          activity={activity} 
                          field="name" 
                          value={activity.name} 
                        />
                      </td>
                      <td className="editable">
                        {editingCell?.id === activity.id && editingCell?.field === 'type' ? (
                          <select
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={saveEdit}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className="inline-edit-select"
                          >
                            <option value="development">Development</option>
                            <option value="production">Production</option>
                          </select>
                        ) : (
                          <span 
                            className={`type-badge ${activity.type} inline-type-badge`}
                            onClick={() => startEditing(activity.id, 'type', activity.type)}
                            title="Click to change type"
                          >
                            {activity.type}
                          </span>
                        )}
                      </td>
                      <td className="editable">
                        {editingCell?.id === activity.id && editingCell?.field === 'zone' ? (
                          <select
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={saveEdit}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className="inline-edit-select"
                          >
                            <option value="North">North</option>
                            <option value="South">South</option>
                            <option value="East">East</option>
                            <option value="West">West</option>
                          </select>
                        ) : (
                          <span
                            className="editable-cell"
                            onClick={() => startEditing(activity.id, 'zone', activity.zone)}
                            title="Click to edit"
                          >
                            {activity.zone}
                          </span>
                        )}
                      </td>
                      <td className="editable">
                        <EditableCell 
                          activity={activity} 
                          field="level" 
                          value={activity.level}
                          type="number"
                        />
                      </td>
                      <td className="editable" style={{ fontFamily: 'JetBrains Mono', fontSize: 13 }}>
                        <EditableCell 
                          activity={activity} 
                          field="startDate" 
                          value={activity.startDate}
                          type="date"
                        />
                      </td>
                      <td className="editable">
                        <EditableCell 
                          activity={activity} 
                          field="duration" 
                          value={activity.duration}
                          type="number"
                        />
                        <span style={{ color: '#666', marginLeft: 2 }}>d</span>
                      </td>
                      <td className="editable" style={{ fontFamily: 'JetBrains Mono' }}>
                        {editingCell?.id === activity.id && editingCell?.field === 'tonnes' ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={saveEdit}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className="inline-edit-input"
                          />
                        ) : (
                          <span 
                            className="editable-cell"
                            onClick={() => startEditing(activity.id, 'tonnes', activity.tonnes)}
                          >
                            {activity.tonnes.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="editable" style={{ fontFamily: 'JetBrains Mono' }}>
                        {activity.grade > 0 ? (
                          <>
                            <EditableCell 
                              activity={activity} 
                              field="grade" 
                              value={activity.grade}
                              type="number"
                            />
                            <span style={{ color: '#666', marginLeft: 2 }}>g/t</span>
                          </>
                        ) : (
                          <span 
                            className="editable-cell"
                            onClick={() => startEditing(activity.id, 'grade', 0)}
                            style={{ color: '#666' }}
                          >
                            -
                          </span>
                        )}
                      </td>
                      <td className="editable">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="progress-bar">
                            <div
                              className={`progress-fill ${activity.progress === 100 ? 'complete' : activity.progress > 0 ? 'in-progress' : 'not-started'}`}
                              style={{ width: `${activity.progress}%` }}
                            />
                          </div>
                          <EditableCell 
                            activity={activity} 
                            field="progress" 
                            value={activity.progress}
                            type="number"
                          />
                          <span style={{ fontSize: 12, color: '#888' }}>%</span>
                        </div>
                      </td>
                      <td className="editable">
                        <EditableCell 
                          activity={activity} 
                          field="crew" 
                          value={activity.crew || '-'}
                          options={[
                            { value: '', label: '-' },
                            ...crewResources.map(r => ({ value: r.name, label: r.name }))
                          ]}
                        />
                      </td>
                      <td className="editable">
                        <EditableCell 
                          activity={activity} 
                          field="equipment" 
                          value={activity.equipment || '-'}
                          options={[
                            { value: '', label: '-' },
                            ...equipmentResources.map(r => ({ value: r.name, label: r.name }))
                          ]}
                        />
                      </td>
                      <td>
                        <select
                          className="wbs-assignment-select"
                          value={activityWbsAssignments[activity.id] || ''}
                          onChange={(e) => assignActivityToWbs(activity.id, e.target.value || null)}
                          title="Assign activity to a WBS element"
                        >
                          <option value="">None</option>
                          {sortedWbsElements.map(wbs => (
                            <option key={wbs.id} value={wbs.id}>
                              {'  '.repeat(wbs.depth)}{wbs.code} {wbs.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button className="action-btn" onClick={() => handleEditActivity(activity)} title="Edit all fields">
                          <Edit3 size={16} />
                        </button>
                        <button className="action-btn delete" onClick={() => handleDeleteActivity(activity.id)} title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className="add-row-btn" onClick={addBlankRow}>
                <Plus size={18} />
                Add New Activity Row
              </button>
            </div>
          )}

          {/* Resources View */}
          {activeView === 'resources' && (
            <div className="resource-container">
              <div className="resource-header">
                <div className="chart-title" title="Manage equipment, crews, and other resources with capacity planning and conflict detection">
                  <Truck size={24} color="#f59e0b" />
                  Resource Management
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {resourceConflicts.length > 0 && (
                    <button 
                      className="baseline-btn"
                      onClick={() => {
                        setLevelingPreview(null);
                        setShowLevelingModal(true);
                      }}
                      title="Automatically reschedule activities to resolve resource conflicts"
                      style={{ background: 'rgba(239, 68, 68, 0.2)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                    >
                      <RefreshCw size={14} />
                      Level Resources
                    </button>
                  )}
                  <button 
                    className="baseline-btn primary"
                    onClick={() => {
                      setEditingResource(null);
                      setResourceForm({ name: '', type: 'equipment', capacity: 1, unit: 'units', color: '#3b82f6' });
                      setShowResourceModal(true);
                    }}
                    title="Add a new resource to the pool"
                  >
                    <Plus size={14} />
                    Add Resource
                  </button>
                </div>
              </div>

              {/* Instructions Box */}
              <div className={`gantt-instructions ${showResourceInstructions ? '' : 'collapsed'}`}>
                <div 
                  className="gantt-instructions-header"
                  onClick={() => setShowResourceInstructions(!showResourceInstructions)}
                  style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                  title="Click to expand or collapse the instructions panel"
                >
                  <h4 style={{ margin: 0 }}>
                    {showResourceInstructions ? '📖' : '📕'} How to Use Resource Management
                  </h4>
                  <span style={{ fontSize: '12px', color: '#888' }}>
                    {showResourceInstructions ? 'Click to hide ▲' : 'Click to expand ▼'}
                  </span>
                </div>
                {showResourceInstructions && (
                  <div className="gantt-instructions-content">
                    <p style={{ margin: '0 0 14px 0', color: '#888', fontSize: '13px', lineHeight: 1.6 }}>
                      Resource Management helps you track equipment and crew availability, detect over-allocations, 
                      and ensure your schedule is feasible with available resources. Changes here sync automatically 
                      with the Activities table and Gantt chart.
                    </p>
                    <div className="gantt-instructions-grid">
                      <div className="gantt-instruction-item" title="Create new equipment or crew resources">
                        <span className="instruction-icon">➕</span>
                        <div>
                          <strong>1. Add Resources</strong>
                          <p>Click "Add Resource" to create equipment (drills, trucks, LHDs) or crew resources. Set the capacity (max available at any time).</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item" title="Assign resources to activities using the matrix grid">
                        <span className="instruction-icon">📊</span>
                        <div>
                          <strong>2. Assign to Activities</strong>
                          <p>Use the Assignment Matrix to allocate resources. Enter quantities in cells - changes sync to the Activities view automatically.</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item" title="System automatically detects when demand exceeds capacity">
                        <span className="instruction-icon">⚠️</span>
                        <div>
                          <strong>3. Check for Conflicts</strong>
                          <p>Red alerts appear when resource demand exceeds capacity. Conflicts are shown in the summary panel, histogram, and on activity rows.</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item" title="Visual chart showing resource demand over time">
                        <span className="instruction-icon">📈</span>
                        <div>
                          <strong>4. Analyze Utilization</strong>
                          <p>The Histogram shows weekly demand. Bars exceeding the dashed capacity line indicate conflicts. Filter to focus on specific resources.</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item" title="Define working days, shifts, and planned shutdowns per resource">
                        <span className="instruction-icon">📅</span>
                        <div>
                          <strong>5. Set Calendars</strong>
                          <p>Click the calendar icon to define working days (Mon-Sun), shifts per day, and planned shutdowns (maintenance, holidays).</p>
                        </div>
                      </div>
                      <div className="gantt-instruction-item" title="Automatically reschedule activities to resolve all conflicts">
                        <span className="instruction-icon">⚡</span>
                        <div>
                          <strong>6. Level Resources</strong>
                          <p>Use "Level Resources" to auto-reschedule activities and eliminate conflicts. Choose priority method and preview before applying.</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Glossary */}
                    <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid rgba(245,158,11,0.15)' }}>
                      <h5 style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        📚 Glossary of Terms
                      </h5>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px', fontSize: '11px' }}>
                        <div style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }} title="The maximum number of this resource available at any point in time">
                          <strong style={{ color: '#10b981' }}>Capacity</strong>
                          <p style={{ margin: '4px 0 0', color: '#888' }}>Max units available at any time</p>
                        </div>
                        <div style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }} title="The highest simultaneous demand for this resource across the entire schedule">
                          <strong style={{ color: '#3b82f6' }}>Peak Usage</strong>
                          <p style={{ margin: '4px 0 0', color: '#888' }}>Highest simultaneous demand</p>
                        </div>
                        <div style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }} title="Percentage of capacity being used at peak demand">
                          <strong style={{ color: '#f59e0b' }}>Utilization %</strong>
                          <p style={{ margin: '4px 0 0', color: '#888' }}>Peak usage ÷ capacity × 100</p>
                        </div>
                        <div style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }} title="When resource demand exceeds available capacity during a time period">
                          <strong style={{ color: '#ef4444' }}>Conflict</strong>
                          <p style={{ margin: '4px 0 0', color: '#888' }}>Demand exceeds capacity</p>
                        </div>
                        <div style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }} title="Defines working days, shifts, and non-working periods for a resource">
                          <strong style={{ color: '#06b6d4' }}>Calendar</strong>
                          <p style={{ margin: '4px 0 0', color: '#888' }}>Working schedule & shutdowns</p>
                        </div>
                        <div style={{ padding: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }} title="Automatic rescheduling to resolve over-allocation">
                          <strong style={{ color: '#a855f7' }}>Leveling</strong>
                          <p style={{ margin: '4px 0 0', color: '#888' }}>Auto-resolve conflicts</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Quick Tips */}
                    <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(245,158,11,0.1)' }}>
                      <h5 style={{ margin: '0 0 8px 0', fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        💡 Quick Tips
                      </h5>
                      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '11px', color: '#666', lineHeight: 1.8 }}>
                        <li title="Resolve conflicts by reducing assignments, rescheduling activities, or increasing capacity"><strong>Resolve conflicts</strong> by: reducing assignments, rescheduling overlapping activities, increasing capacity, or using auto-leveling</li>
                        <li title="Check this before finalizing any schedule"><strong>Utilization &gt;80%</strong> is flagged as "High" - consider adding buffer capacity</li>
                        <li title="Resources sync between the Activities table and this view"><strong>Crew/Equipment changes</strong> in Activities table automatically update resource assignments</li>
                        <li title="Changes are preserved when you save a baseline"><strong>Baselines include</strong> resource assignments - restore to revert resource allocations</li>
                        <li title="Set working days and shutdowns for accurate utilization"><strong>Calendars</strong> define when resources are available - set per resource for accurate planning</li>
                        <li title="Use auto-leveling for quick conflict resolution"><strong>Level Resources</strong> button appears when conflicts exist - preview changes before applying</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Conflict Summary Panel */}
              <div 
                className={`conflict-panel ${resourceConflicts.length === 0 ? 'no-conflicts' : ''}`}
                title={resourceConflicts.length > 0 ? "One or more resources are over-allocated during certain time periods" : "All resources are within their capacity limits"}
              >
                <div className="conflict-header">
                  {resourceConflicts.length > 0 ? (
                    <>
                      <AlertTriangle size={20} color="#ef4444" />
                      <h3>Resource Conflicts Detected</h3>
                      <span className="conflict-count" title="Number of week periods with at least one over-allocated resource">{resourceConflicts.length} periods over-allocated</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle size={20} color="#10b981" />
                      <h3>No Resource Conflicts</h3>
                    </>
                  )}
                </div>
                {resourceConflicts.length > 0 && (
                  <div className="conflict-list">
                    {Object.values(conflictSummary).filter(s => s.conflictWeeks > 0).map(summary => (
                      <div 
                        key={summary.resource.id} 
                        className="conflict-item"
                        title={`${summary.resource.name} is over capacity by up to ${summary.maxOverBy} ${summary.resource.unit} during ${summary.conflictWeeks} week(s)`}
                      >
                        <div className="conflict-item-header">
                          <span className="conflict-resource-name">
                            <span className="resource-color-dot" style={{ background: summary.resource.color }}></span>
                            {summary.resource.name}
                          </span>
                          <span className="conflict-overby" title={`Maximum over-allocation: ${summary.maxOverBy} ${summary.resource.unit} above capacity`}>+{summary.maxOverBy} over</span>
                        </div>
                        <div className="conflict-details">
                          {summary.conflictWeeks} week{summary.conflictWeeks > 1 ? 's' : ''} over capacity ({summary.resource.capacity} {summary.resource.unit})
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {resourceConflicts.length === 0 && (
                  <p style={{ margin: 0, color: '#10b981', fontSize: '13px' }}>
                    All resources are within capacity limits across the schedule.
                  </p>
                )}
              </div>

              <div className="resource-grid">
                {/* Resource Pool Panel */}
                <div className="resource-panel">
                  <div className="resource-panel-title" title="List of all available resources - equipment and crews">
                    <span className="icon">
                      <Database size={16} color="#f59e0b" />
                      Resource Pool
                    </span>
                    <span style={{ fontSize: '11px', color: '#666' }}>{resources.length} resources</span>
                  </div>
                  <table className="resource-table">
                    <thead>
                      <tr>
                        <th title="Resource name and color identifier">Resource</th>
                        <th title="Resource type: Equipment (drills, trucks) or Crew (workers)">Type</th>
                        <th title="Maximum number of this resource available at any given time">Capacity</th>
                        <th title="Working schedule and availability">Calendar</th>
                        <th title="Edit or delete resource">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resources.map(resource => {
                        const calendar = getResourceCalendar(resource.id);
                        const workingDaysCount = calendar.workingDays.length;
                        const hasNonWorking = calendar.nonWorkingPeriods.length > 0;
                        const dayNames = ['', 'M', 'T', 'W', 'T', 'F', 'S', 'S'];
                        const workingDaysStr = calendar.workingDays.map(d => dayNames[d]).join('');
                        
                        return (
                          <tr key={resource.id} title={`${resource.name}: ${resource.capacity} ${resource.unit} available`}>
                            <td>
                              <span className="resource-color-dot" style={{ background: resource.color }} title={`Color: ${resource.color}`}></span>
                              {resource.name}
                            </td>
                            <td>
                              <span 
                                className={`resource-type-badge ${resource.type}`}
                                title={resource.type === 'equipment' ? 'Physical equipment like drills, trucks, LHDs' : 'Work crews or labor teams'}
                              >
                                {resource.type}
                              </span>
                            </td>
                            <td title={`${resource.capacity} ${resource.unit} maximum available`}>
                              <span className="resource-capacity">{resource.capacity}</span>
                              <span style={{ color: '#666', marginLeft: 4, fontSize: '11px' }}>{resource.unit}</span>
                            </td>
                            <td>
                              <span 
                                className={`calendar-badge ${hasNonWorking ? 'has-restrictions' : ''}`}
                                onClick={() => openCalendarEditor(resource.id)}
                                title={`Working: ${workingDaysStr} (${workingDaysCount}/7 days), ${calendar.shiftsPerDay} shifts/day${hasNonWorking ? `, ${calendar.nonWorkingPeriods.length} shutdown(s)` : ''} - Click to edit`}
                              >
                                <Calendar size={10} />
                                {workingDaysCount}/7d
                                {hasNonWorking && <span style={{ marginLeft: 2 }}>⚠</span>}
                              </span>
                            </td>
                            <td>
                              <div className="resource-actions">
                                <button 
                                  className="resource-action-btn"
                                  onClick={() => openCalendarEditor(resource.id)}
                                  title={`Edit calendar for ${resource.name}: Set working days, shifts, and shutdowns`}
                                >
                                  <Calendar size={12} />
                                </button>
                                <button 
                                  className="resource-action-btn"
                                  onClick={() => openEditResource(resource)}
                                  title={`Edit ${resource.name}: Change name, capacity, or type`}
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button 
                                  className="resource-action-btn danger"
                                  onClick={() => deleteResource(resource.id)}
                                  title={`Delete ${resource.name}: Will also remove all assignments`}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Utilization Summary Panel */}
                <div className="resource-panel">
                  <div className="resource-panel-title" title="Overview of how much each resource is being used vs available capacity">
                    <span className="icon">
                      <BarChart2 size={16} color="#f59e0b" />
                      Utilization Summary
                    </span>
                  </div>
                  <table className="resource-table">
                    <thead>
                      <tr>
                        <th title="Resource name">Resource</th>
                        <th title="Maximum units available at any time">Capacity</th>
                        <th title="Highest simultaneous demand across the entire schedule">Peak Usage</th>
                        <th title="Utilization status: OK (≤80%), High (>80%), Over-allocated (>100%)">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resources.map(resource => {
                        const maxUsage = Math.max(...resourceUtilization.map(w => w[`resource_${resource.id}`] || 0));
                        const utilizationPct = (maxUsage / resource.capacity) * 100;
                        const hasConflict = conflictSummary[resource.id]?.conflictWeeks > 0;
                        
                        return (
                          <tr key={resource.id} title={`${resource.name}: Peak ${maxUsage} of ${resource.capacity} (${utilizationPct.toFixed(0)}% utilization)`}>
                            <td>
                              <span className="resource-color-dot" style={{ background: resource.color }}></span>
                              {resource.name}
                            </td>
                            <td title={`${resource.capacity} ${resource.unit} maximum available`}>
                              <span className="resource-capacity">{resource.capacity}</span>
                            </td>
                            <td title={`Highest demand: ${maxUsage} ${resource.unit} (${utilizationPct.toFixed(0)}% of capacity)`}>
                              <span className="resource-capacity" style={{ color: hasConflict ? '#ef4444' : '#10b981' }}>
                                {maxUsage}
                              </span>
                              <span style={{ color: '#666', marginLeft: 4, fontSize: '11px' }}>
                                ({utilizationPct.toFixed(0)}%)
                              </span>
                            </td>
                            <td>
                              {hasConflict ? (
                                <span style={{ color: '#ef4444', fontSize: '12px' }} title="Demand exceeds capacity during one or more periods - reduce assignments or increase capacity">
                                  ⚠️ Over-allocated
                                </span>
                              ) : utilizationPct > 80 ? (
                                <span style={{ color: '#f59e0b', fontSize: '12px' }} title="Resource is heavily utilized (>80%) - monitor for potential bottlenecks">
                                  ⚡ High
                                </span>
                              ) : (
                                <span style={{ color: '#10b981', fontSize: '12px' }} title="Resource utilization is within acceptable limits">
                                  ✓ OK
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Resource Utilization Chart */}
              <div className="utilization-chart-container" title="Weekly resource demand histogram showing usage over time">
                <div className="utilization-header">
                  <div className="resource-panel-title" style={{ margin: 0 }} title="Bar chart showing resource demand for each week of the project">
                    <span className="icon">
                      <TrendingUp size={16} color="#f59e0b" />
                      Resource Histogram
                    </span>
                  </div>
                  <select 
                    className="resource-filter-select"
                    value={selectedResourceFilter}
                    onChange={(e) => setSelectedResourceFilter(e.target.value)}
                    title="Filter to show a specific resource or all resources"
                  >
                    <option value="all">All Resources</option>
                    {resources.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart data={resourceUtilization} margin={{ top: 20, right: 30, left: 10, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,158,11,0.1)" />
                    <XAxis 
                      dataKey="weekLabel" 
                      stroke="#666"
                      tick={{ fill: '#888', fontSize: 10 }}
                      interval={3}
                    />
                    <YAxis 
                      stroke="#666"
                      tick={{ fill: '#888', fontSize: 11 }}
                      label={{ value: 'Units', angle: -90, position: 'insideLeft', fill: '#666', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(20, 20, 35, 0.95)',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    {(selectedResourceFilter === 'all' ? resources : resources.filter(r => r.id === parseInt(selectedResourceFilter))).map(resource => (
                      <React.Fragment key={resource.id}>
                        <Bar 
                          dataKey={`resource_${resource.id}`} 
                          fill={resource.color}
                          name={resource.name}
                          opacity={0.8}
                        />
                        <ReferenceLine 
                          y={resource.capacity} 
                          stroke={resource.color}
                          strokeDasharray="5 5"
                          strokeWidth={2}
                          label={{ 
                            value: `${resource.name} capacity (${resource.capacity})`, 
                            position: 'right', 
                            fill: resource.color, 
                            fontSize: 10 
                          }}
                        />
                      </React.Fragment>
                    ))}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Resource Assignment Matrix */}
              <div className="assignment-panel">
                <div className="resource-panel-title" style={{ marginBottom: '16px' }} title="Grid for assigning resources to activities - enter the quantity needed for each resource/activity combination">
                  <span className="icon">
                    <Layers size={16} color="#f59e0b" />
                    Resource Assignments
                  </span>
                  <span style={{ fontSize: '11px', color: '#666' }}>Enter quantities to assign resources • 0 = not assigned • Changes sync to Activities view</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <div className="assignment-grid" style={{ gridTemplateColumns: `200px repeat(${resources.length}, minmax(80px, 1fr))` }}>
                    {/* Header row */}
                    <div className="assignment-header-cell" title="Activity name">Activity</div>
                    {resources.map(resource => (
                      <div 
                        key={resource.id} 
                        className="assignment-header-cell" 
                        style={{ textAlign: 'center' }}
                        title={`${resource.name} (${resource.type}) - Capacity: ${resource.capacity} ${resource.unit}`}
                      >
                        <span className="resource-color-dot" style={{ background: resource.color, marginRight: 4 }}></span>
                        {resource.name.split(' ')[0]}
                      </div>
                    ))}
                    
                    {/* Activity rows */}
                    {filteredActivities.slice(0, 15).map(activity => {
                      const activityConflicts = getActivityConflicts(activity.id);
                      const hasConflict = activityConflicts.length > 0;
                      
                      return (
                        <React.Fragment key={activity.id}>
                          <div 
                            className="assignment-cell activity-name" 
                            style={{ borderLeft: hasConflict ? '3px solid #ef4444' : 'none' }}
                            title={hasConflict 
                              ? `⚠️ CONFLICT: ${activity.name} - Resources over-allocated: ${activityConflicts.map(c => c.resource.name).filter((v,i,a) => a.indexOf(v) === i).join(', ')}`
                              : `${activity.name} - ${activity.startDate}, ${activity.duration} days`
                            }
                          >
                            {hasConflict && <AlertTriangle size={12} color="#ef4444" style={{ marginRight: 6 }} />}
                            {activity.name.split(' - ')[1] || activity.name}
                          </div>
                          {resources.map(resource => {
                            const assignments = resourceAssignments[activity.id] || [];
                            const assignment = assignments.find(a => a.resourceId === resource.id);
                            const quantity = assignment?.quantity || 0;
                            const cellConflict = activityConflicts.some(c => c.resource.id === resource.id);
                            
                            return (
                              <div key={resource.id} className="assignment-cell">
                                <input
                                  type="number"
                                  className={`assignment-input ${cellConflict ? 'conflict' : ''}`}
                                  min="0"
                                  max="10"
                                  value={quantity}
                                  onChange={(e) => updateResourceAssignment(activity.id, resource.id, parseInt(e.target.value) || 0)}
                                  title={cellConflict 
                                    ? `⚠️ CONFLICT: ${resource.name} over-allocated during this activity period. Current: ${quantity} ${resource.unit}`
                                    : `${resource.name} for ${activity.name}: ${quantity > 0 ? `${quantity} ${resource.unit} assigned` : 'Not assigned (enter quantity)'}`
                                  }
                                />
                              </div>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
                {filteredActivities.length > 15 && (
                  <p style={{ textAlign: 'center', color: '#666', fontSize: '12px', marginTop: '12px' }} title="Apply filters in the Activities view to narrow down the list">
                    Showing first 15 activities. Use filters in Activities view to see specific activities.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* S-Curves View */}
          {activeView === 'scurves' && (
            <div className="scurve-container">
              <div className="scurve-header">
                <div className="chart-title" title="S-Curve Analysis: Tracks cumulative progress over time comparing planned baseline against actual performance">
                  <TrendingUp size={24} color="#f59e0b" />
                  S-Curve Analysis
                </div>
                <div className="scurve-metric-selector">
                  <button
                    className={`scurve-metric-btn ${sCurveMetric === 'tonnes' ? 'active' : ''}`}
                    onClick={() => setSCurveMetric('tonnes')}
                    title="Cumulative ore and waste tonnes moved over time"
                  >
                    Tonnes
                  </button>
                  <button
                    className={`scurve-metric-btn ${sCurveMetric === 'footage' ? 'active' : ''}`}
                    onClick={() => setSCurveMetric('footage')}
                    title="Cumulative development meters advanced over time"
                  >
                    Dev Footage
                  </button>
                  <button
                    className={`scurve-metric-btn ${sCurveMetric === 'progress' ? 'active' : ''}`}
                    onClick={() => setSCurveMetric('progress')}
                    title="Average completion percentage across all activities"
                  >
                    Progress %
                  </button>
                  <button
                    className={`scurve-metric-btn ${sCurveMetric === 'activities' ? 'active' : ''}`}
                    onClick={() => setSCurveMetric('activities')}
                    title="Cumulative count of completed activities over time"
                  >
                    Activities
                  </button>
                </div>
              </div>

              {/* Description Box */}
              <div className="scurve-description">
                <div className="scurve-description-content">
                  <h4>What is an S-Curve?</h4>
                  <p>
                    An S-Curve displays <strong>cumulative progress over time</strong>, showing how work accumulates from project start to finish. 
                    The characteristic "S" shape occurs because projects typically start slow (mobilization), accelerate in the middle (peak production), 
                    and slow down at the end (demobilization/commissioning).
                  </p>
                  <div className="scurve-description-legend">
                    <div className="scurve-desc-item">
                      <span className="scurve-desc-line planned"></span>
                      <span><strong>Planned (Baseline)</strong> — The original scheduled cumulative progress</span>
                    </div>
                    <div className="scurve-desc-item">
                      <span className="scurve-desc-line actual"></span>
                      <span><strong>Actual</strong> — Real cumulative progress achieved to date</span>
                    </div>
                    <div className="scurve-desc-item">
                      <span className="scurve-desc-line forecast"></span>
                      <span><strong>Forecast</strong> — Projected future progress based on current performance (SPI)</span>
                    </div>
                    <div className="scurve-desc-item">
                      <span className="scurve-desc-line today"></span>
                      <span><strong>Data Date</strong> — Current reporting date; separates actuals from forecast</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="scurve-summary-grid">
                <div className="scurve-summary-card" title="Total material movement: Planned tonnes from schedule vs Actual tonnes reported">
                  <div className="label">Total Tonnes</div>
                  <div className="values">
                    <div className="planned" title="Baseline planned tonnes from the schedule">
                      <span className="planned-label">Planned</span>
                      <span className="planned-value">{(sCurveSummary.totalPlannedTonnes / 1000).toFixed(1)}k</span>
                    </div>
                    <div className="actual" title="Actual tonnes moved to date">
                      <span className="actual-label">Actual</span>
                      <span className="actual-value">{(sCurveSummary.totalActualTonnes / 1000).toFixed(1)}k</span>
                    </div>
                  </div>
                  <div className="variance" title="Variance = Actual - Planned. Positive means ahead of plan.">
                    <span className="variance-label">Variance</span>
                    <span className={`variance-value ${sCurveSummary.tonnesVariance >= 0 ? 'positive' : 'negative'}`}>
                      {sCurveSummary.tonnesVariance >= 0 ? '+' : ''}{(sCurveSummary.tonnesVariance / 1000).toFixed(1)}k ({sCurveSummary.tonnesVariancePct.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                <div className="scurve-summary-card" title="Development advance: Planned meters vs Actual meters completed">
                  <div className="label">Development Footage</div>
                  <div className="values">
                    <div className="planned" title="Baseline planned development meters from the schedule">
                      <span className="planned-label">Planned</span>
                      <span className="planned-value">{sCurveSummary.totalPlannedFootage}m</span>
                    </div>
                    <div className="actual" title="Actual development meters advanced to date">
                      <span className="actual-label">Actual</span>
                      <span className="actual-value">{sCurveSummary.totalActualFootage}m</span>
                    </div>
                  </div>
                  <div className="variance" title="Footage variance = Actual - Planned. Positive means ahead of plan.">
                    <span className="variance-label">Variance</span>
                    <span className={`variance-value ${sCurveSummary.footageVariance >= 0 ? 'positive' : 'negative'}`}>
                      {sCurveSummary.footageVariance >= 0 ? '+' : ''}{sCurveSummary.footageVariance}m ({sCurveSummary.footageVariancePct.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                <div className="scurve-summary-card" title="Overall schedule progress: Expected % complete based on schedule vs Actual % reported">
                  <div className="label">Overall Progress</div>
                  <div className="values">
                    <div className="planned" title="Expected progress based on current date vs scheduled activities">
                      <span className="planned-label">Expected</span>
                      <span className="planned-value">{sCurveSummary.expectedProgress.toFixed(1)}%</span>
                    </div>
                    <div className="actual" title="Average actual progress across all activities">
                      <span className="actual-label">Actual</span>
                      <span className="actual-value">{sCurveSummary.avgProgress.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="variance" title="Progress variance = Actual % - Expected %. Positive means ahead of schedule.">
                    <span className="variance-label">Variance</span>
                    <span className={`variance-value ${sCurveSummary.progressVariance >= 0 ? 'positive' : 'negative'}`}>
                      {sCurveSummary.progressVariance >= 0 ? '+' : ''}{sCurveSummary.progressVariance.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="scurve-summary-card" title="Schedule Performance Index (SPI): Key earned value metric measuring schedule efficiency">
                  <div className="label">Schedule Performance</div>
                  <div className="values">
                    <div className="planned" title="SPI = Actual Progress / Expected Progress. SPI > 1.0 means ahead of schedule, SPI < 1.0 means behind.">
                      <span className="planned-label">SPI</span>
                      <span className="planned-value" style={{ color: sCurveSummary.expectedProgress > 0 ? (sCurveSummary.avgProgress / sCurveSummary.expectedProgress >= 1 ? '#10b981' : '#ef4444') : '#888' }}>
                        {sCurveSummary.expectedProgress > 0 ? (sCurveSummary.avgProgress / sCurveSummary.expectedProgress).toFixed(2) : 'N/A'}
                      </span>
                    </div>
                    <div className="actual" title="Current schedule status based on SPI">
                      <span className="actual-label">Status</span>
                      <span className="actual-value" style={{ fontSize: 14, color: sCurveSummary.progressVariance >= 0 ? '#10b981' : '#ef4444' }}>
                        {sCurveSummary.progressVariance >= 0 ? 'Ahead' : 'Behind'}
                      </span>
                    </div>
                  </div>
                  <div className="variance" title="Estimated schedule variance in calendar days">
                    <span className="variance-label">Days</span>
                    <span className={`variance-value ${sCurveSummary.progressVariance >= 0 ? 'positive' : 'negative'}`}>
                      ~{Math.abs(Math.round(sCurveSummary.progressVariance * 3))} days {sCurveSummary.progressVariance >= 0 ? 'ahead' : 'behind'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Main S-Curve Chart */}
              <div className="scurve-chart-container">
                <div className="scurve-chart-header">
                  <div className="scurve-chart-title">
                    <TrendingUp size={18} color="#f59e0b" />
                    Cumulative {sCurveMetric === 'tonnes' ? 'Tonnes' : sCurveMetric === 'footage' ? 'Development Footage' : sCurveMetric === 'progress' ? 'Progress' : 'Activities'} Over Time
                  </div>
                  <div className="scurve-legend">
                    <div className="scurve-legend-item" title="Baseline planned cumulative values from the original schedule">
                      <div className="scurve-legend-line planned"></div>
                      <span>Planned</span>
                    </div>
                    <div className="scurve-legend-item" title="Actual cumulative values achieved to date">
                      <div className="scurve-legend-line actual"></div>
                      <span>Actual</span>
                    </div>
                    <div className="scurve-legend-item" title="Projected future values based on current SPI performance trend">
                      <div className="scurve-legend-line forecast"></div>
                      <span>Forecast</span>
                    </div>
                    <div className="scurve-legend-item" title="Current reporting date - separates historical actuals from future forecast">
                      <div className="scurve-legend-line today"></div>
                      <span>Today</span>
                    </div>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={sCurveData} margin={{ top: 10, right: 30, left: 10, bottom: 30 }}>
                    <defs>
                      <linearGradient id="plannedGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05}/>
                      </linearGradient>
                      <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05}/>
                      </linearGradient>
                      <linearGradient id="varianceGradientPositive" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.05}/>
                      </linearGradient>
                      <linearGradient id="varianceGradientNegative" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,158,11,0.1)" />
                    <XAxis 
                      dataKey="dateLabel" 
                      stroke="#666"
                      tick={{ fill: '#888', fontSize: 11 }}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      stroke="#666"
                      tick={{ fill: '#888', fontSize: 11 }}
                      tickFormatter={(value) => 
                        sCurveMetric === 'tonnes' ? `${(value/1000).toFixed(0)}k` :
                        sCurveMetric === 'footage' ? `${value}m` :
                        sCurveMetric === 'progress' ? `${value}%` :
                        value.toFixed(1)
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(20, 20, 35, 0.95)',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                      formatter={(value, name) => {
                        if (value === null || value === undefined) return ['-', name];
                        const label = name.includes('planned') ? 'Planned' : 
                                     name.includes('forecast') ? 'Forecast' : 'Actual';
                        const formatted = sCurveMetric === 'tonnes' ? `${(value/1000).toFixed(1)}k tonnes` :
                                         sCurveMetric === 'footage' ? `${value}m` :
                                         sCurveMetric === 'progress' ? `${value.toFixed(1)}%` :
                                         `${value.toFixed(1)} activities`;
                        return [formatted, label];
                      }}
                    />
                    
                    {/* Today Reference Line */}
                    <ReferenceLine 
                      x={todayLabel} 
                      stroke="#10b981" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      label={{ 
                        value: 'Today', 
                        position: 'top', 
                        fill: '#10b981', 
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    />
                    
                    {/* Planned Line with fill */}
                    <Area
                      type="monotone"
                      dataKey={sCurveMetric === 'tonnes' ? 'plannedTonnes' : sCurveMetric === 'footage' ? 'plannedFootage' : sCurveMetric === 'progress' ? 'plannedProgress' : 'plannedActivities'}
                      stroke="#3b82f6"
                      strokeWidth={3}
                      fill="url(#plannedGradient)"
                      name="planned"
                      connectNulls={false}
                    />
                    
                    {/* Actual Line with fill */}
                    <Area
                      type="monotone"
                      dataKey={sCurveMetric === 'tonnes' ? 'actualTonnes' : sCurveMetric === 'footage' ? 'actualFootage' : sCurveMetric === 'progress' ? 'actualProgress' : 'actualActivities'}
                      stroke="#f59e0b"
                      strokeWidth={3}
                      fill="url(#actualGradient)"
                      name="actual"
                      connectNulls={false}
                    />
                    
                    {/* Forecast Line (dashed, future only) */}
                    <Line
                      type="monotone"
                      dataKey={sCurveMetric === 'tonnes' ? 'forecastTonnes' : sCurveMetric === 'footage' ? 'forecastFootage' : sCurveMetric === 'progress' ? 'forecastProgress' : 'forecastActivities'}
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="8 4"
                      dot={false}
                      name="forecast"
                      connectNulls={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Activity Status Grid */}
              <div className="scurve-status-grid">
                <div className="scurve-status-card complete" title="Activities with 100% progress reported">
                  <div className="status-value">{sCurveSummary.activitiesComplete}</div>
                  <div className="status-label">Completed Activities</div>
                </div>
                <div className="scurve-status-card in-progress" title="Activities with progress between 1% and 99%">
                  <div className="status-value">{sCurveSummary.activitiesInProgress}</div>
                  <div className="status-label">In Progress</div>
                </div>
                <div className="scurve-status-card not-started" title="Activities with 0% progress - not yet started">
                  <div className="status-value">{sCurveSummary.activitiesNotStarted}</div>
                  <div className="status-label">Not Started</div>
                </div>
              </div>

              {/* Insight Box */}
              <div className={`scurve-insight ${sCurveSummary.progressVariance >= 0 ? 'ahead' : 'behind'}`}>
                <span className="scurve-insight-icon">{sCurveSummary.progressVariance >= 0 ? '📈' : '⚠️'}</span>
                <div className="scurve-insight-text">
                  {sCurveSummary.progressVariance >= 0 ? (
                    <>
                      <strong>Schedule is on track.</strong> The project is currently <strong>{Math.abs(sCurveSummary.progressVariance).toFixed(1)}%</strong> ahead of the planned baseline. 
                      Actual tonnes achieved: <strong>{(sCurveSummary.totalActualTonnes/1000).toFixed(1)}k</strong> out of <strong>{(sCurveSummary.totalPlannedTonnes/1000).toFixed(1)}k</strong> planned.
                      Continue monitoring critical path activities to maintain schedule performance.
                    </>
                  ) : (
                    <>
                      <strong>Schedule variance detected.</strong> The project is currently <strong>{Math.abs(sCurveSummary.progressVariance).toFixed(1)}%</strong> behind the planned baseline.
                      This represents approximately <strong>{Math.abs(Math.round(sCurveSummary.progressVariance * 3))} days</strong> of schedule slippage.
                      Review critical path activities and resource allocation to identify recovery opportunities.
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Critical Path Analysis View */}
          {activeView === 'analysis' && (
            <>
              <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="stat-card">
                  <div className="stat-icon amber"><Zap size={24} /></div>
                  <div className="stat-label">Critical Activities</div>
                  <div className="stat-value">{criticalActivities.length}</div>
                </div>
                <div className="stat-card blue">
                  <div className="stat-icon blue"><Clock size={24} /></div>
                  <div className="stat-label">Project Duration</div>
                  <div className="stat-value">
                    {Math.max(...[...criticalPathData.values()].map(a => a.ef))}<span className="stat-unit">days</span>
                  </div>
                </div>
                <div className="stat-card green">
                  <div className="stat-icon green"><CheckCircle size={24} /></div>
                  <div className="stat-label">Activities with Float</div>
                  <div className="stat-value">{activities.length - criticalActivities.length}</div>
                </div>
              </div>

              <div className="critical-path-container">
                <div className="critical-list">
                  <div className="chart-title">
                    <AlertTriangle size={20} color="#ef4444" />
                    Critical Path Activities
                  </div>
                  {activities
                    .filter(a => criticalActivities.includes(a.id))
                    .map(activity => {
                      const cpData = criticalPathData.get(activity.id);
                      return (
                        <div key={activity.id} className="critical-item critical">
                          <div className={`activity-icon ${activity.type === 'development' ? 'dev' : 'prod'}`}>
                            {activity.type === 'development' ? <Truck size={18} /> : <Box size={18} />}
                          </div>
                          <div className="critical-item-info">
                            <h4>{activity.name}</h4>
                            <p>ES: Day {cpData?.es} • EF: Day {cpData?.ef} • Duration: {activity.duration}d</p>
                          </div>
                          <span className="slack-badge zero">CRITICAL</span>
                        </div>
                      );
                    })}
                </div>

                <div className="critical-list">
                  <div className="chart-title">
                    <CheckCircle size={20} color="#10b981" />
                    Activities with Float
                  </div>
                  {activities
                    .filter(a => !criticalActivities.includes(a.id))
                    .map(activity => {
                      const cpData = criticalPathData.get(activity.id);
                      const slack = cpData?.slack || 0;
                      return (
                        <div key={activity.id} className="critical-item non-critical">
                          <div className={`activity-icon ${activity.type === 'development' ? 'dev' : 'prod'}`}>
                            {activity.type === 'development' ? <Truck size={18} /> : <Box size={18} />}
                          </div>
                          <div className="critical-item-info">
                            <h4>{activity.name}</h4>
                            <p>ES: Day {cpData?.es} • LF: Day {cpData?.lf} • Duration: {activity.duration}d</p>
                          </div>
                          <span className={`slack-badge ${slack > 20 ? 'high' : 'low'}`}>
                            {slack}d float
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          )}

          {/* Tonnage & Grade View */}
          {activeView === 'tonnage' && (
            <>
              <div className="tonnage-grid">
                <div className="tonnage-card">
                  <Box size={40} color="#f59e0b" />
                  <div className="tonnage-value ore">{(stats.oreTonnes / 1000).toFixed(1)} kt</div>
                  <div className="stat-label">Ore Tonnes</div>
                </div>
                <div className="tonnage-card">
                  <Truck size={40} color="#666" />
                  <div className="tonnage-value waste">{(stats.wasteTonnes / 1000).toFixed(1)} kt</div>
                  <div className="stat-label">Waste Tonnes</div>
                </div>
                <div className="tonnage-card">
                  <Target size={40} color="#10b981" />
                  <div className="tonnage-value metal">{stats.metalContent.toFixed(1)} t</div>
                  <div className="stat-label">Metal Content</div>
                </div>
              </div>

              <div className="charts-grid">
                <div className="chart-card">
                  <div className="chart-title">
                    <TrendingUp size={20} color="#f59e0b" />
                    Cumulative Metal Production
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="month" stroke="#666" fontSize={12} />
                      <YAxis stroke="#666" fontSize={12} />
                      <Tooltip
                        contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="metal" name="Metal (t)" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', strokeWidth: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="chart-card">
                  <div className="chart-title">
                    <Database size={20} color="#f59e0b" />
                    Ore vs Waste Ratio
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="month" stroke="#666" fontSize={12} />
                      <YAxis stroke="#666" fontSize={12} />
                      <Tooltip
                        contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
                      />
                      <Legend />
                      <Bar dataKey="ore" name="Ore (t)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="waste" name="Waste (t)" fill="#444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="table-container">
                <div className="table-header">
                  <div className="chart-title" style={{ marginBottom: 0 }}>
                    <Database size={20} color="#f59e0b" />
                    Production Detail by Activity
                  </div>
                </div>
                <table className="activities-table">
                  <thead>
                    <tr>
                      <th>Activity</th>
                      <th>Zone/Level</th>
                      <th>Tonnes</th>
                      <th>Grade (g/t)</th>
                      <th>Metal (t)</th>
                      <th>Material Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.filter(a => a.tonnes > 0).map(activity => (
                      <tr key={activity.id}>
                        <td style={{ color: '#fff', fontWeight: 500 }}>{activity.name}</td>
                        <td>{activity.zone} / {activity.level}</td>
                        <td style={{ fontFamily: 'JetBrains Mono' }}>{activity.tonnes.toLocaleString()}</td>
                        <td style={{ fontFamily: 'JetBrains Mono' }}>{activity.grade > 0 ? activity.grade.toFixed(2) : '-'}</td>
                        <td style={{ fontFamily: 'JetBrains Mono', color: '#10b981' }}>
                          {activity.grade > 0 ? (activity.tonnes * activity.grade / 1000).toFixed(2) : '-'}
                        </td>
                        <td>
                          <span className={`type-badge ${activity.waste ? 'development' : 'production'}`}>
                            {activity.waste ? 'Waste' : 'Ore'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Monte Carlo Simulation View */}
          {activeView === 'montecarlo' && (
            <div className="mc-container">
              {/* Parameters Panel */}
              <div className="mc-params-panel">
                <div className="mc-params-header">
                  <div className="chart-title" style={{ marginBottom: 0 }}>
                    <Settings size={20} color="#f59e0b" />
                    Input Parameters
                  </div>
                </div>
                
                <div className="mc-params-body">
                  {Object.entries(mcParams).map(([key, param]) => (
                    <div key={key} className="mc-param-group">
                      <div className="mc-param-header">
                        <span className="mc-param-label">{param.label}</span>
                        <span className="mc-param-unit">{param.unit}</span>
                      </div>
                      
                      <div className="mc-param-dist">
                        <select
                          value={param.distribution}
                          onChange={(e) => updateMcParam(key, 'distribution', e.target.value)}
                        >
                          <option value="fixed">Fixed Value</option>
                          <option value="normal">Normal</option>
                          <option value="triangular">Triangular</option>
                          <option value="uniform">Uniform</option>
                          <option value="lognormal">Lognormal</option>
                        </select>
                      </div>
                      
                      <div className={`mc-param-inputs ${param.distribution === 'triangular' ? 'triple' : ''}`}>
                        {param.distribution === 'fixed' && (
                          <div className="mc-input-group">
                            <label>Value</label>
                            <input
                              type="number"
                              value={param.value || ''}
                              onChange={(e) => updateMcParam(key, 'value', parseFloat(e.target.value) || 0)}
                            />
                          </div>
                        )}
                        
                        {(param.distribution === 'normal' || param.distribution === 'lognormal') && (
                          <>
                            <div className="mc-input-group">
                              <label>Mean</label>
                              <input
                                type="number"
                                value={param.mean || ''}
                                onChange={(e) => updateMcParam(key, 'mean', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                            <div className="mc-input-group">
                              <label>Std Dev</label>
                              <input
                                type="number"
                                value={param.stdDev || ''}
                                onChange={(e) => updateMcParam(key, 'stdDev', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                          </>
                        )}
                        
                        {param.distribution === 'triangular' && (
                          <>
                            <div className="mc-input-group">
                              <label>Min</label>
                              <input
                                type="number"
                                value={param.min || ''}
                                onChange={(e) => updateMcParam(key, 'min', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                            <div className="mc-input-group">
                              <label>Mode</label>
                              <input
                                type="number"
                                value={param.mode || ''}
                                onChange={(e) => updateMcParam(key, 'mode', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                            <div className="mc-input-group">
                              <label>Max</label>
                              <input
                                type="number"
                                value={param.max || ''}
                                onChange={(e) => updateMcParam(key, 'max', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                          </>
                        )}
                        
                        {param.distribution === 'uniform' && (
                          <>
                            <div className="mc-input-group">
                              <label>Min</label>
                              <input
                                type="number"
                                value={param.min || ''}
                                onChange={(e) => updateMcParam(key, 'min', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                            <div className="mc-input-group">
                              <label>Max</label>
                              <input
                                type="number"
                                value={param.max || ''}
                                onChange={(e) => updateMcParam(key, 'max', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mc-run-section">
                  <div className="mc-iterations">
                    <label>Iterations:</label>
                    <input
                      type="number"
                      value={mcIterations}
                      onChange={(e) => setMcIterations(Math.max(100, parseInt(e.target.value) || 1000))}
                      min="100"
                      max="50000"
                      step="1000"
                    />
                  </div>
                  <button 
                    className={`mc-run-btn ${mcRunning ? 'running' : ''}`}
                    onClick={runSimulation}
                    disabled={mcRunning}
                  >
                    {mcRunning ? (
                      <>
                        <RefreshCw size={18} className="spinning" />
                        Running Simulation...
                      </>
                    ) : (
                      <>
                        <Play size={18} />
                        Run Simulation
                      </>
                    )}
                  </button>
                </div>
              </div>
              
              {/* Results Panel */}
              <div className="mc-results-panel">
                {!mcStats ? (
                  <div className="mc-chart-card" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="mc-empty-state">
                      <Shuffle size={64} />
                      <h3>No Simulation Results</h3>
                      <p>Configure your input parameters and run the Monte Carlo simulation to see probabilistic NSR analysis.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Summary Stats */}
                    <div className="mc-stats-grid">
                      <div className="mc-stat-card">
                        <div className="mc-stat-label">Expected NPV</div>
                        <div className="mc-stat-value">${(mcStats.npv.mean / 1000000).toFixed(2)}M</div>
                        <div className="mc-stat-sub">σ = ${(mcStats.npv.stdDev / 1000000).toFixed(2)}M</div>
                      </div>
                      <div className="mc-stat-card green">
                        <div className="mc-stat-label">P50 NPV</div>
                        <div className="mc-stat-value">${(mcStats.npv.p50 / 1000000).toFixed(2)}M</div>
                        <div className="mc-stat-sub">Median outcome</div>
                      </div>
                      <div className="mc-stat-card blue">
                        <div className="mc-stat-label">NSR per Tonne</div>
                        <div className="mc-stat-value">${mcStats.nsrPerTonne.mean.toFixed(2)}</div>
                        <div className="mc-stat-sub">P10: ${mcStats.nsrPerTonne.p10.toFixed(2)} | P90: ${mcStats.nsrPerTonne.p90.toFixed(2)}</div>
                      </div>
                      <div className="mc-stat-card purple">
                        <div className="mc-stat-label">Prob. of Profit</div>
                        <div className="mc-stat-value">{mcStats.probabilityOfProfit.toFixed(1)}%</div>
                        <div className="mc-stat-sub">NSR &gt; 0</div>
                      </div>
                    </div>
                    
                    {/* Charts Row */}
                    <div className="mc-charts-grid">
                      {/* NPV Distribution Histogram */}
                      <div className="mc-chart-card">
                        <div className="chart-title">
                          <BarChart2 size={20} color="#f59e0b" />
                          NPV Distribution
                        </div>
                        <ResponsiveContainer width="100%" height={240}>
                          <BarChart data={mcStats.histogram}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis 
                              dataKey="binMid" 
                              stroke="#666" 
                              fontSize={11}
                              tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`}
                            />
                            <YAxis stroke="#666" fontSize={11} tickFormatter={(v) => `${v.toFixed(0)}%`} />
                            <Tooltip
                              contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
                              formatter={(value, name) => [`${value.toFixed(1)}%`, 'Frequency']}
                              labelFormatter={(v) => `NPV: $${(v/1000000).toFixed(2)}M`}
                            />
                            <Bar dataKey="frequency" fill="#f59e0b" radius={[2, 2, 0, 0]} />
                            <ReferenceLine x={mcStats.npv.mean} stroke="#10b981" strokeDasharray="5 5" label={{ value: 'Mean', fill: '#10b981', fontSize: 10 }} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      
                      {/* Cumulative Probability Curve */}
                      <div className="mc-chart-card">
                        <div className="chart-title">
                          <TrendingUp size={20} color="#f59e0b" />
                          Cumulative Probability (S-Curve)
                        </div>
                        <ResponsiveContainer width="100%" height={240}>
                          <AreaChart data={cumulativeData}>
                            <defs>
                              <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis 
                              dataKey="npv" 
                              stroke="#666" 
                              fontSize={11}
                              tickFormatter={(v) => `$${v.toFixed(0)}M`}
                            />
                            <YAxis stroke="#666" fontSize={11} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                            <Tooltip
                              contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8 }}
                              formatter={(value) => [`${value.toFixed(1)}%`, 'Probability ≤']}
                              labelFormatter={(v) => `NPV: $${v.toFixed(2)}M`}
                            />
                            <Area type="monotone" dataKey="probability" stroke="#3b82f6" fill="url(#cumGrad)" strokeWidth={2} />
                            <ReferenceLine y={50} stroke="#f59e0b" strokeDasharray="5 5" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    
                    {/* Percentiles */}
                    <div className="mc-chart-card">
                      <div className="chart-title">
                        <Target size={20} color="#f59e0b" />
                        NPV Percentiles
                      </div>
                      <div className="mc-percentiles">
                        <div className="mc-percentile">
                          <div className="mc-percentile-label">P10 (Downside)</div>
                          <div className="mc-percentile-value">${(mcStats.npv.p10 / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="mc-percentile">
                          <div className="mc-percentile-label">P25</div>
                          <div className="mc-percentile-value">${(mcStats.npv.p25 / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="mc-percentile">
                          <div className="mc-percentile-label">P50 (Median)</div>
                          <div className="mc-percentile-value" style={{ color: '#10b981' }}>${(mcStats.npv.p50 / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="mc-percentile">
                          <div className="mc-percentile-label">P75</div>
                          <div className="mc-percentile-value">${(mcStats.npv.p75 / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="mc-percentile">
                          <div className="mc-percentile-label">P90 (Upside)</div>
                          <div className="mc-percentile-value">${(mcStats.npv.p90 / 1000000).toFixed(2)}M</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Sensitivity Analysis */}
                    <div className="mc-chart-card">
                      <div className="chart-title">
                        <Activity size={20} color="#f59e0b" />
                        Sensitivity Analysis (Tornado Chart)
                      </div>
                      <div style={{ padding: '10px 0' }}>
                        {sensitivityData.map(item => (
                          <div key={item.param} className="mc-sensitivity-bar">
                            <div className="mc-sensitivity-label">{item.label}</div>
                            <div className="mc-sensitivity-track">
                              <div 
                                className={`mc-sensitivity-fill ${item.correlation >= 0 ? 'positive' : 'negative'}`}
                                style={{ width: `${Math.abs(item.correlation) * 50}%` }}
                              />
                              <div style={{
                                position: 'absolute',
                                left: '50%',
                                top: 0,
                                bottom: 0,
                                width: '2px',
                                background: 'rgba(255,255,255,0.2)'
                              }} />
                            </div>
                            <div className="mc-sensitivity-value" style={{ color: item.correlation >= 0 ? '#10b981' : '#ef4444' }}>
                              {item.correlation >= 0 ? '+' : ''}{(item.correlation * 100).toFixed(0)}%
                            </div>
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(30,30,45,0.5)', borderRadius: 8, fontSize: 12, color: '#888' }}>
                        <strong style={{ color: '#ccc' }}>Interpretation:</strong> Shows correlation between each input parameter and NPV. 
                        <span style={{ color: '#10b981' }}> Positive values</span> indicate parameters where increases raise NPV.
                        <span style={{ color: '#ef4444' }}> Negative values</span> indicate cost parameters where increases lower NPV.
                      </div>
                    </div>
                    
                    {/* Summary Statistics Table */}
                    <div className="mc-chart-card">
                      <div className="chart-title">
                        <Database size={20} color="#f59e0b" />
                        Detailed Statistics
                      </div>
                      <table className="activities-table" style={{ marginTop: 10 }}>
                        <thead>
                          <tr>
                            <th>Metric</th>
                            <th>Mean</th>
                            <th>Std Dev</th>
                            <th>Min</th>
                            <th>P10</th>
                            <th>P50</th>
                            <th>P90</th>
                            <th>Max</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td style={{ color: '#fff', fontWeight: 500 }}>NPV ($M)</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.npv.mean / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.npv.stdDev / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.npv.min / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.npv.p10 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono', color: '#10b981' }}>{(mcStats.npv.p50 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.npv.p90 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.npv.max / 1000000).toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: '#fff', fontWeight: 500 }}>NSR ($M)</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.nsr.mean / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.nsr.stdDev / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.nsr.min / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.nsr.p10 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono', color: '#10b981' }}>{(mcStats.nsr.p50 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.nsr.p90 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.nsr.max / 1000000).toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: '#fff', fontWeight: 500 }}>NSR/Tonne ($)</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{mcStats.nsrPerTonne.mean.toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{mcStats.nsrPerTonne.stdDev.toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{mcStats.nsrPerTonne.min.toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{mcStats.nsrPerTonne.p10.toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono', color: '#10b981' }}>{mcStats.nsrPerTonne.p50.toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{mcStats.nsrPerTonne.p90.toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{mcStats.nsrPerTonne.max.toFixed(2)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: '#fff', fontWeight: 500 }}>Operating Margin ($M)</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.operatingMargin.mean / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.operatingMargin.stdDev / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.operatingMargin.min / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.operatingMargin.p10 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono', color: '#10b981' }}>{(mcStats.operatingMargin.p50 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.operatingMargin.p90 / 1000000).toFixed(2)}</td>
                            <td style={{ fontFamily: 'JetBrains Mono' }}>{(mcStats.operatingMargin.max / 1000000).toFixed(2)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Activity Modal */}
      {isModalOpen && selectedActivity && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedActivity.id && activities.find(a => a.id === selectedActivity.id) ? 'Edit Activity' : 'New Activity'}</h2>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full">
                  <label>Activity Name</label>
                  <input
                    type="text"
                    value={selectedActivity.name}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, name: e.target.value })}
                    placeholder="e.g., Level 1450 - Access Drive"
                  />
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select
                    value={selectedActivity.type}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, type: e.target.value })}
                  >
                    <option value="development">Development</option>
                    <option value="production">Production</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Zone</label>
                  <select
                    value={selectedActivity.zone}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, zone: e.target.value })}
                  >
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="East">East</option>
                    <option value="West">West</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Level (m)</label>
                  <input
                    type="number"
                    value={selectedActivity.level}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, level: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={selectedActivity.startDate}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, startDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Duration (days)</label>
                  <input
                    type="number"
                    value={selectedActivity.duration}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, duration: parseInt(e.target.value) || 1 })}
                  />
                </div>
                <div className="form-group">
                  <label>Progress (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={selectedActivity.progress}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, progress: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                  />
                </div>
                <div className="form-group">
                  <label>Tonnes</label>
                  <input
                    type="number"
                    value={selectedActivity.tonnes}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, tonnes: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label>Grade (g/t)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={selectedActivity.grade}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, grade: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label>Material Type</label>
                  <select
                    value={selectedActivity.waste ? 'waste' : 'ore'}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, waste: e.target.value === 'waste' })}
                  >
                    <option value="ore">Ore</option>
                    <option value="waste">Waste</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Crew</label>
                  <input
                    type="text"
                    value={selectedActivity.crew}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, crew: e.target.value })}
                    placeholder="e.g., Dev Team A"
                  />
                </div>
                <div className="form-group">
                  <label>Equipment</label>
                  <input
                    type="text"
                    value={selectedActivity.equipment}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, equipment: e.target.value })}
                    placeholder="e.g., Jumbo 1"
                  />
                </div>
                <div className="form-group">
                  <label>Planned Footage (m)</label>
                  <input
                    type="number"
                    value={selectedActivity.footage || 0}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, footage: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label>Actual Tonnes</label>
                  <input
                    type="number"
                    value={selectedActivity.actualTonnes || 0}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, actualTonnes: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label>Actual Footage (m)</label>
                  <input
                    type="number"
                    value={selectedActivity.actualFootage || 0}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, actualFootage: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group full">
                  <label>Comment</label>
                  <input
                    type="text"
                    value={selectedActivity.comment || ''}
                    onChange={(e) => setSelectedActivity({ ...selectedActivity, comment: e.target.value })}
                    placeholder="Add any notes or comments..."
                  />
                </div>
                <div className="form-group full">
                  <label>Dependencies (Activity IDs)</label>
                  <select
                    multiple
                    value={selectedActivity.dependencies.map(String)}
                    onChange={(e) => setSelectedActivity({
                      ...selectedActivity,
                      dependencies: Array.from(e.target.selectedOptions, option => parseInt(option.value))
                    })}
                    style={{ height: '100px' }}
                  >
                    {activities.filter(a => a.id !== selectedActivity.id).map(a => (
                      <option key={a.id} value={a.id}>{a.id}: {a.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveActivity}>Save Activity</button>
            </div>
          </div>
        </div>
      )}

      {/* Break/Split Modal */}
      {breakModalOpen && breakActivityId && (
        <div className="modal-overlay" onClick={() => setBreakModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '500px' }}>
            <div className="modal-header">
              <h2>Add Break / Interruption</h2>
              <button className="modal-close" onClick={() => setBreakModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: '#888', marginBottom: '20px', fontSize: '14px' }}>
                Add a break to: <strong style={{ color: '#fff' }}>{activities.find(a => a.id === breakActivityId)?.name}</strong>
              </p>
              
              {/* Quick reason selection */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>
                  Reason
                </label>
                <div className="break-reason-list">
                  {['Equipment Maintenance', 'Ventilation', 'Ground Support', 'Resource Conflict', 'Blasting Window', 'Scheduled Shutdown', 'Other'].map(reason => (
                    <span
                      key={reason}
                      className={`break-reason-chip ${breakForm.reason === reason ? 'selected' : ''}`}
                      onClick={() => setBreakForm({ ...breakForm, reason })}
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="form-grid">
                <div className="form-group">
                  <label>Break Starts After Day</label>
                  <input
                    type="number"
                    min="1"
                    max={(activities.find(a => a.id === breakActivityId)?.duration || 1) - 1}
                    value={breakForm.startDay}
                    onChange={(e) => setBreakForm({ ...breakForm, startDay: parseInt(e.target.value) || 1 })}
                  />
                  <span style={{ fontSize: '11px', color: '#666', marginTop: '4px', display: 'block' }}>
                    Activity duration: {activities.find(a => a.id === breakActivityId)?.duration} days
                  </span>
                </div>
                <div className="form-group">
                  <label>Break Duration (days)</label>
                  <input
                    type="number"
                    min="1"
                    value={breakForm.duration}
                    onChange={(e) => setBreakForm({ ...breakForm, duration: parseInt(e.target.value) || 1 })}
                  />
                </div>
              </div>
              
              {breakForm.reason === 'Other' && (
                <div className="form-group" style={{ marginTop: '16px' }}>
                  <label>Custom Reason</label>
                  <input
                    type="text"
                    placeholder="Enter reason for break..."
                    value={breakForm.reason === 'Other' ? '' : breakForm.reason}
                    onChange={(e) => setBreakForm({ ...breakForm, reason: e.target.value || 'Other' })}
                  />
                </div>
              )}
              
              {/* Existing breaks list */}
              {(activities.find(a => a.id === breakActivityId)?.breaks || []).length > 0 && (
                <div className="existing-breaks-list">
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
                    Existing Breaks
                  </label>
                  {(activities.find(a => a.id === breakActivityId)?.breaks || []).map(brk => (
                    <div key={brk.id} className="existing-break-item">
                      <div className="existing-break-info">
                        <span>{brk.reason}</span>
                        <span>After day {brk.startDay} • {brk.duration} day(s)</span>
                      </div>
                      <button 
                        className="remove-break-btn"
                        onClick={() => removeBreakFromActivity(breakActivityId, brk.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBreakModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addBreakToActivity}>Add Break</button>
            </div>
          </div>
        </div>
      )}

      {/* Baseline Modal */}
      {showBaselineModal && (
        <div className="modal-overlay" onClick={() => setShowBaselineModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '550px' }}>
            <div className="modal-header">
              <h2>Manage Baselines</h2>
              <button className="modal-close" onClick={() => setShowBaselineModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: '#888', marginBottom: '20px', fontSize: '13px', lineHeight: 1.6 }}>
                A baseline is a snapshot of your schedule at a point in time. Use baselines to track schedule performance 
                and compare current dates against your original plan.
              </p>
              
              {/* Create new baseline */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <input
                  type="text"
                  className="filter-input"
                  placeholder="Enter baseline name (e.g., 'Original Plan', 'Re-baseline Jan 2024')"
                  value={baselineName}
                  onChange={(e) => setBaselineName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveBaseline()}
                  style={{ flex: 1, padding: '12px' }}
                />
                <button className="baseline-btn primary" onClick={saveBaseline}>
                  <Plus size={16} />
                  Save
                </button>
              </div>
              
              {/* Existing baselines */}
              {baselines.length > 0 ? (
                <div className="baseline-list">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <label style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>
                      Saved Baselines ({baselines.length})
                    </label>
                    {overlayBaselines.length > 0 && (
                      <span style={{ fontSize: '11px', color: '#f59e0b' }}>
                        {overlayBaselines.length} overlay{overlayBaselines.length > 1 ? 's' : ''} active (max 4)
                      </span>
                    )}
                  </div>
                  {baselines.map((baseline, idx) => {
                    const isOverlay = overlayBaselines.includes(baseline.id);
                    const overlayIndex = overlayBaselines.indexOf(baseline.id);
                    const colorScheme = overlayIndex >= 0 ? baselineColors[overlayIndex % baselineColors.length] : null;
                    
                    return (
                      <div 
                        key={baseline.id} 
                        className={`baseline-item ${activeBaseline === baseline.id ? 'active' : ''} ${isOverlay ? 'overlay-active' : ''}`}
                        style={isOverlay ? { borderLeftColor: colorScheme.stroke, borderLeftWidth: '3px' } : {}}
                      >
                        <div className="baseline-item-info">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="baseline-item-name">{baseline.name}</span>
                            {isOverlay && (
                              <span 
                                style={{ 
                                  width: '12px', 
                                  height: '12px', 
                                  borderRadius: '3px', 
                                  background: colorScheme.fill,
                                  border: `1px solid ${colorScheme.stroke}`
                                }}
                                title={`Overlay color: ${colorScheme.label}`}
                              />
                            )}
                          </div>
                          <span className="baseline-item-date">
                            Created: {new Date(baseline.createdAt).toLocaleString()} • {baseline.activities.length} activities
                          </span>
                        </div>
                        <div className="baseline-item-actions" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <label 
                            style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#888', cursor: 'pointer' }}
                            title="Show this baseline as an overlay in the Gantt chart"
                          >
                            <input 
                              type="checkbox" 
                              checked={isOverlay}
                              onChange={() => toggleOverlayBaseline(baseline.id)}
                              style={{ width: '14px', height: '14px', accentColor: '#f59e0b' }}
                            />
                            Overlay
                          </label>
                          <button 
                            className={`baseline-btn ${activeBaseline === baseline.id ? '' : 'primary'}`}
                            onClick={() => setActiveBaseline(activeBaseline === baseline.id ? null : baseline.id)}
                            style={{ padding: '6px 12px', fontSize: '11px' }}
                            title="Select as primary baseline for variance calculation"
                          >
                            {activeBaseline === baseline.id ? 'Deselect' : 'Select'}
                          </button>
                          <button 
                            className="baseline-btn"
                            onClick={() => restoreFromBaseline(baseline.id)}
                            style={{ padding: '6px 10px' }}
                            title="Restore current schedule from this baseline"
                          >
                            <RotateCcw size={14} />
                          </button>
                          <button 
                            className="baseline-btn danger"
                            onClick={() => deleteBaseline(baseline.id)}
                            style={{ padding: '6px 10px' }}
                            title="Delete this baseline"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#666' }}>
                  <Database size={40} color="#444" style={{ marginBottom: '12px' }} />
                  <p style={{ margin: 0 }}>No baselines saved yet</p>
                  <p style={{ margin: '8px 0 0', fontSize: '12px' }}>Enter a name above and click Save to create your first baseline</p>
                </div>
              )}
              
              {/* Instructions */}
              {baselines.length > 0 && (
                <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                  <div style={{ fontSize: '12px', color: '#ccc', lineHeight: 1.6 }}>
                    <strong style={{ color: '#f59e0b' }}>Tips:</strong><br />
                    • <strong>Select</strong> — Choose primary baseline for variance calculations (shown in metrics panel)<br />
                    • <strong>Overlay</strong> — Display baseline bars in Gantt chart (up to 4, each with different color)<br />
                    • <strong><RotateCcw size={12} style={{ verticalAlign: 'middle' }} /></strong> — Restore schedule to baseline dates (cannot be undone)
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBaselineModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Resource Modal */}
      {showResourceModal && (
        <div className="modal-overlay" onClick={() => setShowResourceModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '450px' }}>
            <div className="modal-header">
              <h2>{editingResource ? 'Edit Resource' : 'Add New Resource'}</h2>
              <button className="modal-close" onClick={() => setShowResourceModal(false)} title="Close without saving">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Resource Name</label>
                <input
                  type="text"
                  className="filter-input"
                  placeholder="e.g., Jumbo Drill, Development Crew"
                  value={resourceForm.name}
                  onChange={(e) => setResourceForm(prev => ({ ...prev, name: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px' }}
                  title="Enter a unique, descriptive name for this resource"
                />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Type</label>
                  <select
                    className="filter-select"
                    value={resourceForm.type}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, type: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px' }}
                    title="Equipment: Physical assets like drills, trucks, LHDs. Crew: Labor teams and personnel."
                  >
                    <option value="equipment">Equipment</option>
                    <option value="crew">Crew</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Color</label>
                  <input
                    type="color"
                    value={resourceForm.color}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, color: e.target.value }))}
                    style={{ width: '100%', height: '40px', padding: '2px', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '6px', background: 'rgba(30,30,45,0.8)', cursor: 'pointer' }}
                    title="Pick a color to identify this resource in charts and the assignment matrix"
                  />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Capacity (Available Units)</label>
                  <input
                    type="number"
                    className="filter-input"
                    min="1"
                    max="100"
                    value={resourceForm.capacity}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, capacity: parseInt(e.target.value) || 1 }))}
                    style={{ width: '100%', padding: '10px 12px' }}
                    title="Maximum number of this resource available at any point in time. If demand exceeds this, a conflict is flagged."
                  />
                </div>
                
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Unit Label</label>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="e.g., units, crews, machines"
                    value={resourceForm.unit}
                    onChange={(e) => setResourceForm(prev => ({ ...prev, unit: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px' }}
                    title="Label for the unit of measurement (e.g., 'units', 'crews', 'machines', 'people')"
                  />
                </div>
              </div>
              
              <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <p style={{ margin: 0, fontSize: '12px', color: '#888', lineHeight: 1.5 }}>
                  <strong style={{ color: '#3b82f6' }}>Capacity</strong> is the maximum number of this resource available at any time. 
                  If activities require more than this, a conflict will be flagged.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResourceModal(false)} title="Cancel and close without saving">Cancel</button>
              <button className="btn btn-primary" onClick={saveResource} title={editingResource ? "Save changes to this resource" : "Add this resource to the pool"}>
                {editingResource ? 'Save Changes' : 'Add Resource'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resource Calendar Modal */}
      {showCalendarModal && (
        <div className="modal-overlay" onClick={() => setShowCalendarModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '550px' }}>
            <div className="modal-header">
              <h2>Edit Resource Calendar</h2>
              <button className="modal-close" onClick={() => setShowCalendarModal(false)} title="Close without saving">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: '#888', marginBottom: '20px', fontSize: '13px', lineHeight: 1.6 }}>
                Configure the working schedule for <strong style={{ color: '#f59e0b' }}>
                  {resources.find(r => r.id === editingCalendarResourceId)?.name}
                </strong>. This affects utilization calculations and resource leveling.
              </p>
              
              {/* Working Days */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '10px' }}>
                  Working Days
                  <span style={{ float: 'right', color: '#666' }}>{calendarForm.workingDays.length}/7 days selected</span>
                </label>
                <div className="calendar-day-selector">
                  {[
                    { day: 1, label: 'Mon' },
                    { day: 2, label: 'Tue' },
                    { day: 3, label: 'Wed' },
                    { day: 4, label: 'Thu' },
                    { day: 5, label: 'Fri' },
                    { day: 6, label: 'Sat' },
                    { day: 7, label: 'Sun' }
                  ].map(({ day, label }) => (
                    <button
                      key={day}
                      className={`calendar-day-btn ${calendarForm.workingDays.includes(day) ? 'active' : ''}`}
                      onClick={() => toggleWorkingDay(day)}
                      title={calendarForm.workingDays.includes(day) ? `Remove ${label} from working days` : `Add ${label} to working days`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Shifts Configuration */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Shifts Per Day</label>
                  <select
                    className="filter-select"
                    value={calendarForm.shiftsPerDay}
                    onChange={(e) => setCalendarForm(prev => ({ ...prev, shiftsPerDay: parseInt(e.target.value) }))}
                    style={{ width: '100%', padding: '10px 12px' }}
                    title="Number of shifts operated per working day"
                  >
                    <option value={1}>1 shift</option>
                    <option value={2}>2 shifts</option>
                    <option value={3}>3 shifts</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Hours Per Shift</label>
                  <select
                    className="filter-select"
                    value={calendarForm.hoursPerShift}
                    onChange={(e) => setCalendarForm(prev => ({ ...prev, hoursPerShift: parseInt(e.target.value) }))}
                    style={{ width: '100%', padding: '10px 12px' }}
                    title="Length of each shift in hours"
                  >
                    <option value={8}>8 hours</option>
                    <option value={10}>10 hours</option>
                    <option value={12}>12 hours</option>
                  </select>
                </div>
              </div>
              
              {/* Operating Hours Summary */}
              <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', marginBottom: '20px' }}>
                <div style={{ fontSize: '12px', color: '#10b981' }}>
                  <strong>Weekly Operating Hours:</strong> {calendarForm.workingDays.length * calendarForm.shiftsPerDay * calendarForm.hoursPerShift} hours
                  <span style={{ color: '#888', marginLeft: '8px' }}>
                    ({calendarForm.workingDays.length} days × {calendarForm.shiftsPerDay} shifts × {calendarForm.hoursPerShift} hrs)
                  </span>
                </div>
              </div>
              
              {/* Non-Working Periods */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '10px' }}>
                  Planned Shutdowns / Non-Working Periods
                </label>
                
                {/* Add new period */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr auto', gap: '8px', marginBottom: '12px' }}>
                  <input
                    type="date"
                    className="filter-input"
                    value={newNonWorkingPeriod.start}
                    onChange={(e) => setNewNonWorkingPeriod(prev => ({ ...prev, start: e.target.value }))}
                    style={{ padding: '8px' }}
                    title="Start date of shutdown"
                  />
                  <input
                    type="date"
                    className="filter-input"
                    value={newNonWorkingPeriod.end}
                    onChange={(e) => setNewNonWorkingPeriod(prev => ({ ...prev, end: e.target.value }))}
                    style={{ padding: '8px' }}
                    title="End date of shutdown"
                  />
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="Reason (e.g., Maintenance, Holiday)"
                    value={newNonWorkingPeriod.reason}
                    onChange={(e) => setNewNonWorkingPeriod(prev => ({ ...prev, reason: e.target.value }))}
                    style={{ padding: '8px' }}
                    title="Description of the shutdown period"
                  />
                  <button
                    className="baseline-btn primary"
                    onClick={addNonWorkingPeriod}
                    style={{ padding: '8px 12px' }}
                    title="Add this shutdown period"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                
                {/* List of periods */}
                {calendarForm.nonWorkingPeriods.length > 0 ? (
                  <div className="non-working-period-list">
                    {calendarForm.nonWorkingPeriods.map((period, idx) => (
                      <div key={idx} className="non-working-period-item">
                        <div className="period-info">
                          <div className="period-dates">{period.start} → {period.end}</div>
                          <div className="period-reason">{period.reason}</div>
                        </div>
                        <button
                          className="resource-action-btn danger"
                          onClick={() => removeNonWorkingPeriod(idx)}
                          title="Remove this shutdown period"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: '#666', fontSize: '12px', textAlign: 'center', padding: '20px' }}>
                    No planned shutdowns. Add periods when this resource is unavailable.
                  </p>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCalendarModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveResourceCalendar}>Save Calendar</button>
            </div>
          </div>
        </div>
      )}

      {/* Resource Leveling Modal */}
      {showLevelingModal && (
        <div className="modal-overlay" onClick={() => setShowLevelingModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '600px' }}>
            <div className="modal-header">
              <h2>Resource Leveling</h2>
              <button className="modal-close" onClick={() => setShowLevelingModal(false)} title="Close">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: '#888', marginBottom: '20px', fontSize: '13px', lineHeight: 1.6 }}>
                Resource leveling automatically reschedules activities to resolve resource conflicts while respecting dependencies.
                Currently <strong style={{ color: '#ef4444' }}>{resourceConflicts.length} conflict periods</strong> detected.
              </p>
              
              {/* Leveling Method */}
              <div className="leveling-options">
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '10px' }}>
                    Leveling Priority Method
                  </label>
                  <div className="leveling-method-selector">
                    <button
                      className={`leveling-method-btn ${levelingOptions.method === 'priority' ? 'active' : ''}`}
                      onClick={() => setLevelingOptions(prev => ({ ...prev, method: 'priority' }))}
                      title="Development activities take priority over production"
                    >
                      <div className="method-title">By Type</div>
                      <div className="method-desc">Dev before Production</div>
                    </button>
                    <button
                      className={`leveling-method-btn ${levelingOptions.method === 'startDate' ? 'active' : ''}`}
                      onClick={() => setLevelingOptions(prev => ({ ...prev, method: 'startDate' }))}
                      title="Earlier activities take priority"
                    >
                      <div className="method-title">By Date</div>
                      <div className="method-desc">First come, first served</div>
                    </button>
                    <button
                      className={`leveling-method-btn ${levelingOptions.method === 'criticalPath' ? 'active' : ''}`}
                      onClick={() => setLevelingOptions(prev => ({ ...prev, method: 'criticalPath' }))}
                      title="Critical path activities are never delayed"
                    >
                      <div className="method-title">Critical Path</div>
                      <div className="method-desc">Protect critical activities</div>
                    </button>
                  </div>
                </div>
                
                {/* Options */}
                <div style={{ display: 'flex', gap: '20px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#888', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={levelingOptions.respectDependencies}
                      onChange={(e) => setLevelingOptions(prev => ({ ...prev, respectDependencies: e.target.checked }))}
                      style={{ width: '16px', height: '16px', accentColor: '#f59e0b' }}
                    />
                    Respect Dependencies
                  </label>
                </div>
              </div>
              
              {/* Preview Button */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <button
                  className="baseline-btn primary"
                  onClick={() => performResourceLeveling(true)}
                  disabled={isLeveling}
                  style={{ flex: 1 }}
                  title="Calculate leveling changes without applying them"
                >
                  {isLeveling ? 'Calculating...' : 'Preview Changes'}
                </button>
              </div>
              
              {/* Preview Results */}
              {levelingPreview && (
                <div className="leveling-preview">
                  <h4>Leveling Preview</h4>
                  <div className="leveling-stats">
                    <div className="leveling-stat">
                      <div className="stat-label">Activities Moved</div>
                      <div className={`stat-value ${levelingPreview.stats.activitiesMoved > 0 ? 'warning' : 'success'}`}>
                        {levelingPreview.stats.activitiesMoved}
                      </div>
                    </div>
                    <div className="leveling-stat">
                      <div className="stat-label">Max Delay</div>
                      <div className={`stat-value ${levelingPreview.stats.maxDelay > 14 ? 'danger' : levelingPreview.stats.maxDelay > 0 ? 'warning' : 'success'}`}>
                        {levelingPreview.stats.maxDelay} days
                      </div>
                    </div>
                    <div className="leveling-stat">
                      <div className="stat-label">Original End</div>
                      <div className="stat-value">{levelingPreview.stats.originalEndDate}</div>
                    </div>
                    <div className="leveling-stat">
                      <div className="stat-label">New End</div>
                      <div className={`stat-value ${levelingPreview.stats.projectDelay > 0 ? 'danger' : 'success'}`}>
                        {levelingPreview.stats.newEndDate}
                        {levelingPreview.stats.projectDelay > 0 && (
                          <span style={{ fontSize: '11px', marginLeft: '6px' }}>
                            (+{levelingPreview.stats.projectDelay}d)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* List of changes */}
                  {levelingPreview.stats.activitiesMoved > 0 && (
                    <div className="leveling-changes-list">
                      <label style={{ display: 'block', fontSize: '11px', color: '#888', marginBottom: '8px', textTransform: 'uppercase' }}>
                        Activities to be rescheduled:
                      </label>
                      {levelingPreview.activities
                        .filter(a => a.startDate !== a.originalStartDate)
                        .slice(0, 10)
                        .map(activity => (
                          <div key={activity.id} className="leveling-change-item">
                            <span className="activity-name">{activity.name}</span>
                            <span className="date-change">{activity.originalStartDate} → {activity.startDate}</span>
                            <span className="delay-days">
                              +{daysBetween(parseDate(activity.originalStartDate), parseDate(activity.startDate))}d
                            </span>
                          </div>
                        ))}
                      {levelingPreview.activities.filter(a => a.startDate !== a.originalStartDate).length > 10 && (
                        <p style={{ color: '#666', fontSize: '11px', textAlign: 'center', marginTop: '8px' }}>
                          ...and {levelingPreview.activities.filter(a => a.startDate !== a.originalStartDate).length - 10} more
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowLevelingModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={applyLevelingPreview}
                disabled={!levelingPreview}
                title={levelingPreview ? "Apply the leveling changes to your schedule" : "Click 'Preview Changes' first"}
              >
                Apply Leveling
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WBS Management Modal */}
      {showWbsModal && (
        <div className="modal-overlay" onClick={() => setShowWbsModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '500px' }}>
            <div className="modal-header">
              <h2>{editingWbs ? 'Edit WBS Element' : 'Add WBS Element'}</h2>
              <button className="modal-close" onClick={() => setShowWbsModal(false)} title="Close">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>WBS Code</label>
                <input
                  type="text"
                  className="filter-input"
                  placeholder="e.g., 1.0, 1.1, 2.0"
                  value={wbsForm.code}
                  onChange={(e) => setWbsForm(prev => ({ ...prev, code: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px' }}
                  title="Unique code for this WBS element (e.g., 1.0, 1.1, 2.1.1)"
                />
              </div>
              
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Name</label>
                <input
                  type="text"
                  className="filter-input"
                  placeholder="e.g., North Zone Development"
                  value={wbsForm.name}
                  onChange={(e) => setWbsForm(prev => ({ ...prev, name: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px' }}
                  title="Descriptive name for this WBS element"
                />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Parent WBS</label>
                  <select
                    className="filter-select"
                    value={wbsForm.parentId || ''}
                    onChange={(e) => setWbsForm(prev => ({ ...prev, parentId: e.target.value || null }))}
                    style={{ width: '100%', padding: '10px 12px' }}
                    title="Optional parent WBS element for hierarchy"
                  >
                    <option value="">None (Top Level)</option>
                    {wbsElements
                      .filter(w => w.id !== editingWbs?.id)
                      .map(w => (
                        <option key={w.id} value={w.id}>{w.code} - {w.name}</option>
                      ))}
                  </select>
                </div>
                
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>Color</label>
                  <input
                    type="color"
                    value={wbsForm.color}
                    onChange={(e) => setWbsForm(prev => ({ ...prev, color: e.target.value }))}
                    style={{ width: '100%', height: '40px', padding: '2px', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '6px', background: 'rgba(30,30,45,0.8)', cursor: 'pointer' }}
                    title="Color to identify this WBS element in the Gantt chart"
                  />
                </div>
              </div>
              
              <div style={{ padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <p style={{ margin: 0, fontSize: '12px', color: '#888', lineHeight: 1.5 }}>
                  <strong style={{ color: '#3b82f6' }}>WBS (Work Breakdown Structure)</strong> organizes activities into hierarchical groups.
                  Use the Gantt "WBS" grouping option to view activities by their WBS assignment.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowWbsModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveWbs}>
                {editingWbs ? 'Save Changes' : 'Add WBS'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Exclusion Constraint Modal */}
      {showExclusionModal && (
        <div className="modal-overlay" onClick={() => setShowExclusionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '650px', maxHeight: '85vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>{editingExclusion ? 'Edit Exclusion Constraint' : 'Manage Exclusion Constraints'}</h2>
              <button className="modal-close" onClick={() => setShowExclusionModal(false)} title="Close">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ flex: 1, overflow: 'auto' }}>
              {/* Explanation */}
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)', marginBottom: '20px' }}>
                <p style={{ margin: 0, fontSize: '12px', color: '#ccc', lineHeight: 1.6 }}>
                  <strong style={{ color: '#ef4444' }}>Exclusion Constraints</strong> prevent activities from overlapping due to:
                  <br />• <strong>Ventilation</strong> - Activities sharing the same exhaust raise
                  <br />• <strong>Re-entry</strong> - Blast clearance requirements
                  <br />• <strong>Ground control</strong> - Adjacent stopes or pillars
                  <br />• <strong>Equipment access</strong> - Shared access routes
                </p>
              </div>
              
              {/* Add/Edit Form */}
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
                <h4 style={{ color: '#f59e0b', marginBottom: '12px', fontSize: '13px' }}>
                  {editingExclusion ? 'Edit Constraint' : 'Add New Constraint'}
                </h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#888', marginBottom: '4px' }}>Activity A</label>
                    <select
                      className="filter-select"
                      value={exclusionForm.activityA}
                      onChange={(e) => setExclusionForm(prev => ({ ...prev, activityA: e.target.value }))}
                      style={{ width: '100%', padding: '8px' }}
                    >
                      <option value="">Select activity...</option>
                      {activities.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#888', marginBottom: '4px' }}>Activity B</label>
                    <select
                      className="filter-select"
                      value={exclusionForm.activityB}
                      onChange={(e) => setExclusionForm(prev => ({ ...prev, activityB: e.target.value }))}
                      style={{ width: '100%', padding: '8px' }}
                    >
                      <option value="">Select activity...</option>
                      {activities.filter(a => a.id.toString() !== exclusionForm.activityA).map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#888', marginBottom: '4px' }}>Reason</label>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="e.g., Shared ventilation raise, Adjacent stopes, Blast clearance"
                      value={exclusionForm.reason}
                      onChange={(e) => setExclusionForm(prev => ({ ...prev, reason: e.target.value }))}
                      style={{ width: '100%', padding: '8px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: '#888', marginBottom: '4px' }}>Min Gap (days)</label>
                    <input
                      type="number"
                      className="filter-input"
                      placeholder="0"
                      min="0"
                      value={exclusionForm.minGapDays}
                      onChange={(e) => setExclusionForm(prev => ({ ...prev, minGapDays: parseInt(e.target.value) || 0 }))}
                      style={{ width: '100%', padding: '8px' }}
                      title="Minimum days between activities (0 = cannot overlap at all)"
                    />
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-primary" onClick={saveExclusionConstraint}>
                    {editingExclusion ? 'Update Constraint' : 'Add Constraint'}
                  </button>
                  {editingExclusion && (
                    <button className="btn btn-secondary" onClick={() => {
                      setEditingExclusion(null);
                      setExclusionForm({ activityA: '', activityB: '', reason: '', minGapDays: 0 });
                    }}>
                      Cancel Edit
                    </button>
                  )}
                </div>
              </div>
              
              {/* Existing Constraints List */}
              <div>
                <h4 style={{ color: '#fff', marginBottom: '12px', fontSize: '13px' }}>
                  Existing Constraints ({exclusionConstraints.length})
                </h4>
                
                {exclusionConstraints.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#666', fontSize: '12px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                    No exclusion constraints defined. Add constraints above to prevent activities from overlapping.
                  </div>
                ) : (
                  <div style={{ border: '1px solid rgba(245,158,11,0.2)', borderRadius: '8px', overflow: 'hidden' }}>
                    {exclusionConstraints.map(constraint => {
                      const actA = activities.find(a => a.id === constraint.activityA);
                      const actB = activities.find(a => a.id === constraint.activityB);
                      const violation = exclusionViolations.find(v => v.constraint.id === constraint.id);
                      
                      return (
                        <div 
                          key={constraint.id} 
                          className={`exclusion-item ${violation ? (violation.severity === 'critical' ? 'violated' : 'warning') : ''}`}
                        >
                          <div className="exclusion-activities">
                            <div className="exclusion-pair">
                              <span className="exclusion-activity-name" title={actA?.name}>
                                {actA?.name || `ID: ${constraint.activityA}`}
                              </span>
                              <span className="exclusion-separator">⚡</span>
                              <span className="exclusion-activity-name" title={actB?.name}>
                                {actB?.name || `ID: ${constraint.activityB}`}
                              </span>
                            </div>
                            <div className="exclusion-reason">
                              {constraint.reason}
                              {constraint.minGapDays > 0 && (
                                <span className="exclusion-gap">Min gap: {constraint.minGapDays} days</span>
                              )}
                            </div>
                          </div>
                          <div className="exclusion-status">
                            <span className={`exclusion-badge ${violation ? (violation.severity === 'critical' ? 'violated' : 'warning') : 'ok'}`}>
                              {violation ? (violation.severity === 'critical' ? '⚠ VIOLATED' : '⚠ WARNING') : '✓ OK'}
                            </span>
                            <div className="exclusion-actions">
                              <button
                                className="resource-action-btn"
                                onClick={() => openEditExclusion(constraint)}
                                title="Edit constraint"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button
                                className="resource-action-btn danger"
                                onClick={() => deleteExclusionConstraint(constraint.id)}
                                title="Delete constraint"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              
              {/* Violations Summary */}
              {exclusionViolations.length > 0 && (
                <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  <h4 style={{ color: '#ef4444', marginBottom: '8px', fontSize: '13px' }}>
                    ⚠ {exclusionViolations.length} Violation{exclusionViolations.length > 1 ? 's' : ''} Detected
                  </h4>
                  <p style={{ margin: 0, fontSize: '11px', color: '#888', lineHeight: 1.5 }}>
                    Reschedule the affected activities to resolve these violations. Activities must either:
                    <br />• Not overlap in time at all, OR
                    <br />• Have at least the required gap between them
                  </p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowExclusionModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      
      {/* Import Modal */}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => { setShowImportModal(false); setImportPreview(null); setImportError(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: '700px', maxHeight: '85vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>Import Data</h2>
              <button className="modal-close" onClick={() => { setShowImportModal(false); setImportPreview(null); }} title="Close">
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ flex: 1, overflow: 'auto' }}>
              {importError && (
                <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', marginBottom: '16px' }}>
                  <p style={{ margin: 0, color: '#ef4444', fontSize: '13px' }}>
                    <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                    {importError}
                  </p>
                </div>
              )}
              
              {!importPreview ? (
                <div style={{ textAlign: 'center', padding: '32px' }}>
                  <Upload size={48} color="#666" style={{ marginBottom: '16px' }} />
                  <h3 style={{ color: '#fff', marginBottom: '8px' }}>Select a File to Import</h3>
                  <p style={{ color: '#888', fontSize: '13px', marginBottom: '24px' }}>
                    Upload an Excel (.xlsx) or CSV file with your schedule data.
                  </p>
                  <button className="btn btn-secondary" onClick={downloadImportTemplate} style={{ marginBottom: '16px' }}>
                    <Download size={16} style={{ marginRight: '8px' }} />
                    Download Template
                  </button>
                  <p style={{ color: '#666', fontSize: '11px' }}>
                    Use the template to see the required format
                  </p>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <CheckCircle size={18} color="#10b981" />
                      <span style={{ color: '#fff', fontWeight: 500 }}>File parsed: {importPreview.fileName}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>
                      Sheets found: {importPreview.sheets.join(', ')}
                    </p>
                  </div>
                  
                  {/* Activities Preview */}
                  {importPreview.activities.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ color: '#f59e0b', marginBottom: '12px', fontSize: '14px' }}>
                        📋 Activities ({importPreview.activities.length} rows)
                      </h4>
                      <div style={{ maxHeight: '200px', overflow: 'auto', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '8px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                          <thead>
                            <tr style={{ background: 'rgba(0,0,0,0.3)', position: 'sticky', top: 0 }}>
                              <th style={{ padding: '8px', textAlign: 'left', color: '#888', fontWeight: 500 }}>ID</th>
                              <th style={{ padding: '8px', textAlign: 'left', color: '#888', fontWeight: 500 }}>Name</th>
                              <th style={{ padding: '8px', textAlign: 'left', color: '#888', fontWeight: 500 }}>Type</th>
                              <th style={{ padding: '8px', textAlign: 'left', color: '#888', fontWeight: 500 }}>Zone</th>
                              <th style={{ padding: '8px', textAlign: 'left', color: '#888', fontWeight: 500 }}>Start</th>
                              <th style={{ padding: '8px', textAlign: 'right', color: '#888', fontWeight: 500 }}>Duration</th>
                              <th style={{ padding: '8px', textAlign: 'right', color: '#888', fontWeight: 500 }}>Tonnes</th>
                            </tr>
                          </thead>
                          <tbody>
                            {importPreview.activities.slice(0, 10).map((a, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <td style={{ padding: '8px', color: '#666' }}>{a.id}</td>
                                <td style={{ padding: '8px', color: '#fff' }}>{a.name}</td>
                                <td style={{ padding: '8px', color: a.type === 'production' ? '#10b981' : '#3b82f6' }}>{a.type}</td>
                                <td style={{ padding: '8px', color: '#ccc' }}>{a.zone}</td>
                                <td style={{ padding: '8px', color: '#ccc', fontFamily: 'JetBrains Mono' }}>{a.startDate}</td>
                                <td style={{ padding: '8px', color: '#ccc', textAlign: 'right' }}>{a.duration}d</td>
                                <td style={{ padding: '8px', color: '#ccc', textAlign: 'right' }}>{a.tonnes.toLocaleString()}</td>
                              </tr>
                            ))}
                            {importPreview.activities.length > 10 && (
                              <tr>
                                <td colSpan={7} style={{ padding: '8px', color: '#666', textAlign: 'center', fontStyle: 'italic' }}>
                                  ... and {importPreview.activities.length - 10} more rows
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  
                  {/* Resources Preview */}
                  {importPreview.resources.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ color: '#3b82f6', marginBottom: '12px', fontSize: '14px' }}>
                        🚜 Resources ({importPreview.resources.length} rows)
                      </h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {importPreview.resources.map((r, idx) => (
                          <div key={idx} style={{ 
                            padding: '6px 12px', 
                            background: 'rgba(59,130,246,0.1)', 
                            border: '1px solid rgba(59,130,246,0.2)', 
                            borderRadius: '6px',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: r.color }}></div>
                            <span style={{ color: '#fff' }}>{r.name}</span>
                            <span style={{ color: '#666' }}>({r.type})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* WBS Preview */}
                  {importPreview.wbs.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ color: '#f59e0b', marginBottom: '12px', fontSize: '14px' }}>
                        📁 WBS Elements ({importPreview.wbs.length} rows)
                      </h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {importPreview.wbs.map((w, idx) => (
                          <div key={idx} style={{ 
                            padding: '6px 12px', 
                            background: 'rgba(245,158,11,0.1)', 
                            border: '1px solid rgba(245,158,11,0.2)', 
                            borderRadius: '6px',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: w.color }}></div>
                            <span style={{ color: '#888', fontFamily: 'JetBrains Mono' }}>{w.code}</span>
                            <span style={{ color: '#fff' }}>{w.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Import Options */}
                  <div style={{ padding: '16px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                    <h4 style={{ color: '#fff', marginBottom: '12px', fontSize: '13px' }}>Import Options</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                      <button 
                        className="btn btn-secondary"
                        onClick={() => applyImport({ replaceActivities: false, replaceResources: false, replaceWbs: false })}
                        style={{ padding: '12px' }}
                      >
                        <Plus size={16} style={{ marginRight: '8px' }} />
                        Merge with Existing
                        <span style={{ display: 'block', fontSize: '10px', color: '#888', marginTop: '4px' }}>
                          Add to current data (skip duplicates)
                        </span>
                      </button>
                      <button 
                        className="btn btn-primary"
                        onClick={() => applyImport({ replaceActivities: true, replaceResources: true, replaceWbs: true })}
                        style={{ padding: '12px' }}
                      >
                        <RefreshCw size={16} style={{ marginRight: '8px' }} />
                        Replace All
                        <span style={{ display: 'block', fontSize: '10px', color: 'rgba(255,255,255,0.7)', marginTop: '4px' }}>
                          Clear and replace with imported data
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
              
              {/* Format Requirements */}
              <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <h4 style={{ color: '#3b82f6', marginBottom: '10px', fontSize: '13px' }}>📋 Required Format</h4>
                <div style={{ fontSize: '11px', color: '#888', lineHeight: 1.6 }}>
                  <p style={{ margin: '0 0 8px 0' }}><strong style={{ color: '#fff' }}>Activities sheet</strong> (required columns):</p>
                  <ul style={{ margin: '0 0 12px 16px', padding: 0 }}>
                    <li><code style={{ color: '#f59e0b' }}>Name</code> - Activity name</li>
                    <li><code style={{ color: '#f59e0b' }}>Type</code> - "development" or "production"</li>
                    <li><code style={{ color: '#f59e0b' }}>Zone</code> - Mining zone (North, South, etc.)</li>
                    <li><code style={{ color: '#f59e0b' }}>Start Date</code> - Format: YYYY-MM-DD</li>
                    <li><code style={{ color: '#f59e0b' }}>Duration (days)</code> - Work duration in days</li>
                  </ul>
                  <p style={{ margin: '0 0 8px 0' }}><strong style={{ color: '#fff' }}>Optional columns</strong>: ID, Level, Plan Tonnes, Actual Tonnes, Grade (g/t), Waste, Plan Footage (m), Actual Footage (m), Progress %, Crew, Equipment, Dependencies, Comment</p>
                  <p style={{ margin: 0 }}><strong style={{ color: '#fff' }}>Dependencies</strong> use comma-separated activity IDs: "1, 2, 3"</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={downloadImportTemplate}>
                <Download size={14} style={{ marginRight: '6px' }} />
                Download Template
              </button>
              <button className="btn btn-secondary" onClick={() => { setShowImportModal(false); setImportPreview(null); }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
