import { Fragment, useMemo } from 'react';
import { Circle, Path, Text as SvgText } from 'react-native-svg';
import { type StrokeOrder } from './characterGuideArtwork';

type StrokeOrderGuideProps = {
  strokeOrder: StrokeOrder;
  isDarkMode: boolean;
};

export function StrokeOrderGuide({ strokeOrder, isDarkMode }: StrokeOrderGuideProps) {
  const strokes = useMemo(() => strokeOrder.map((stroke) => {
    const match = /^M\s*(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/.exec(stroke.path);
    if (!match) throw new Error('A stroke guide must begin with an absolute SVG move.');
    return { ...stroke, start: { x: Number(match[1]), y: Number(match[2]) } };
  }), [strokeOrder]);
  const strokeCueColor = isDarkMode ? '#A1BFA7' : '#315746';
  const solidBadgeText = isDarkMode ? '#172720' : '#FFFFFF';

  return (
    <>
      {strokes.map(({ path, arrow }, index) => (
        <Fragment key={index}>
          <Path
            testID="stroke-order-path"
            d={path}
            fill="none"
            stroke={strokeCueColor}
            strokeWidth={1.6}
            strokeDasharray="3 2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            testID="stroke-order-arrow"
            d={arrow}
            fill="none"
            stroke={strokeCueColor}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Fragment>
      ))}
      {strokes.map(({ label, start }, index) => {
        const { x: startX, y: startY } = start;
        return (
          <Fragment key={index}>
            <Path
              testID="stroke-order-leader"
              d={`M${label.x} ${label.y} L${startX} ${startY}`}
              stroke={strokeCueColor}
              strokeWidth={0.8}
            />
            <Circle
              testID="stroke-order-start"
              cx={startX}
              cy={startY}
              r={2.2}
              fill={isDarkMode ? '#FFBF69' : '#A33D16'}
              stroke={isDarkMode ? '#202824' : '#FFFEFC'}
              strokeWidth={0.88}
            />
            <Circle cx={label.x} cy={label.y} r={4.5} fill={strokeCueColor} />
            <SvgText
              testID="stroke-order-number"
              x={label.x}
              y={label.y}
              alignmentBaseline="central"
              textAnchor="middle"
              fontSize={6.5}
              fontWeight="bold"
              fill={solidBadgeText}
            >
              {index + 1}
            </SvgText>
          </Fragment>
        );
      })}
    </>
  );
}
