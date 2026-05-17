export const palette = {
  bgTop: '#A0E7FF',
  bgBottom: '#FFE9C7',
  card: '#FFFFFF',
  cardShadow: 'rgba(60, 64, 120, 0.18)',
  ink: '#2B2D5C',
  inkSoft: '#6F73A6',
  outline: '#2B2D5C',
  yellow: '#FFD23F',
  pink: '#FF8FB1',
  green: '#7BD389',
  white: '#FFFFFF',
  vertex: '#FFFFFF',
  vertexBorder: '#2B2D5C',
  vertexNumber: '#2B2D5C',
  edge: '#C9CDF0',
  pathTrace: '#FFC93C',
  pathTraceEdge: '#FFB400',
  potentialMove: '#9BE5A6',
  potentialMoveBorder: '#3CA85A',
  selected: '#FFD23F',
  disabledSeat: '#E2E4F2',
};

export const playerColors = {
  1: { primary: '#FF6B6B', secondary: '#FFD7D7', label: 'Red' },
  2: { primary: '#4DA3FF', secondary: '#D6EAFF', label: 'Blue' },
  3: { primary: '#54C58A', secondary: '#D6F3E2', label: 'Green' },
  4: { primary: '#FFC93C', secondary: '#FFEFC2', label: 'Yellow' },
};

export const fonts = {
  display: 'Fredoka_700Bold',
  heading: 'Fredoka_600SemiBold',
  body: 'Fredoka_500Medium',
  bodyRegular: 'Fredoka_400Regular',
};

export const radii = {
  sm: 12,
  md: 18,
  lg: 26,
  pill: 999,
};

export const shadows = {
  card: {
    shadowColor: palette.cardShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  button: {
    shadowColor: palette.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
};
