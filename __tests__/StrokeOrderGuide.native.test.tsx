import { render } from '@testing-library/react-native';
import { describe, expect, it, jest } from '@jest/globals';
import * as mockReact from 'react';
import type { PropsWithChildren } from 'react';
import { StrokeOrderGuide } from '../StrokeOrderGuide';

jest.mock('react-native-svg', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Shape = ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) =>
    mockReact.createElement('svg-element', props, children);
  return { Circle: Shape, Path: Shape, Text };
});

describe('stroke guide rendering', () => {
  it.each([
    { dark: false, dot: '#A33D16', text: '#FFFFFF' },
    { dark: true, dot: '#FFBF69', text: '#172720' },
  ])('renders linked exact starts with dark mode $dark', async ({ dark, dot, text }) => {
    const app = await render(<StrokeOrderGuide isDarkMode={dark} strokeOrder={[{
      path: 'M 12,18 L30 40',
      arrow: 'M25 37 L30 40 L29 34',
      label: { x: 5, y: 8 },
    }]} />);
    expect(app.getByTestId('stroke-order-start').props).toMatchObject({ cx: 12, cy: 18, fill: dot });
    expect(app.getByTestId('stroke-order-number').props).toMatchObject({ x: 5, y: 8, fill: text });
    expect(app.getByTestId('stroke-order-leader').props.d).toBe('M5 8 L12 18');
    expect(app.getByTestId('stroke-order-path').props.d).toBe('M 12,18 L30 40');
  });

  it('renders an empty authored sequence', async () => {
    const app = await render(<StrokeOrderGuide isDarkMode={false} strokeOrder={[]} />);
    expect(app.queryByTestId('stroke-order-start')).toBeNull();
  });
});
