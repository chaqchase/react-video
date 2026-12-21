import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;

const SEEK_RING = "M11.6 3.35A9.05 9.05 0 1 1 5.1 5.2";
const SEEK_ARROW = "M12 1l.300 6.6L7.5 3.9Z";
const PIP_FRAME = "M22.2 11V7.8a5 5 0 0 0-5-5H6.8a5 5 0 0 0-5 5v8.4a5 5 0 0 0 5 5h4.6";

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <Icon viewBox="0 0 16 17" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" {...props}>
      <path d="M2.1 1.9 14.3 8.5 2.1 15.1Z" />
    </Icon>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <Icon viewBox="0 0 13 16" {...props}>
      <rect x=".25" width="5.1" height="16" rx="1.3" />
      <rect x="7.65" width="5.1" height="16" rx="1.3" />
    </Icon>
  );
}

export function ReplayIcon(props: IconProps) {
  return (
    <StrokeIcon viewBox="0 0 21 25" {...props}>
      <path d={SEEK_RING} />
      <path d={SEEK_ARROW} fill="currentColor" strokeWidth=".8" />
    </StrokeIcon>
  );
}

/**
 * The speaker. The skin reads `--rv-volume` from the mute button, so each wave fades with
 * the level, and the slash falls across the speaker when it's muted.
 */
export function VolumeIcon(props: IconProps) {
  return (
    <Icon viewBox="0 0 512 512" {...props}>
      <path d="M32 200q0-24 24-24h70l91-75q39-22 39 19v272q0 41-39 19l-91-75H56q-24 0-24-24Z" />
      <path data-wave="slash" d="M94 404 434 56" stroke="currentColor" strokeWidth="50" strokeLinecap="round" />
      <g data-wave="all" fill="none" stroke="currentColor" strokeWidth="32" strokeLinecap="round">
        <path data-wave="low" d="M320 192q32 64 0 128" />
        <path data-wave="mid" d="M368 144q64 112 0 224" />
        <path data-wave="high" d="M416 96q96 160 0 320" />
      </g>
    </Icon>
  );
}

/** Drawn in strokes, which stay crisp at any size and take a fraction of the bytes. */
function StrokeIcon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <Icon fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      {children}
    </Icon>
  );
}

export function FullscreenEnterIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      <path d="M22 14c0 3.770 0 5.660-1.170 6.830C19.660 22 17.770 22 14 22M10 22c-3.770 0-5.660 0-6.830-1.170C2 19.660 2 17.770 2 14M10 2C6.230 2 4.340 2 3.170 3.170 2 4.340 2 6.230 2 10M14 2c3.770 0 5.660 0 6.830 1.170C22 4.340 22 6.230 22 10" />
    </StrokeIcon>
  );
}

export function FullscreenExitIcon(props: IconProps) {
  return (
    <StrokeIcon viewBox="1.5 1.5 12 12" strokeWidth="1.05" {...props}>
      <path d="M5.6 2.2v2.4a1 1 0 0 1-1 1H2.2M9.4 2.2v2.4a1 1 0 0 0 1 1h2.4M5.6 12.8v-2.4a1 1 0 0 0-1-1H2.2M9.4 12.8v-2.4a1 1 0 0 1 1-1h2.4" />
    </StrokeIcon>
  );
}

export function PipEnterIcon(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="1.6" {...props}>
      <path d={PIP_FRAME} />
      <rect x="13.25" y="13.15" width="8.9" height="7.9" rx="2.2" />
      <path d="M7 8l4.5 4.5m.25-4v4.25H7.5" />
    </StrokeIcon>
  );
}

export function PipExitIcon(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="1.6" {...props}>
      <path d={PIP_FRAME} />
      <rect x="13.25" y="13.15" width="8.9" height="7.9" rx="2.2" />
      <path d="M12 12.5 7.5 8m-.25 4V7.75h4.25" />
    </StrokeIcon>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path
        data-icon="gear"
        display="none"
        fillRule="evenodd"
        d="M10 2h4l.6 2.4 2.7 1.5 2.4-.7 2 3.6-1.7 1.8v2.8l1.7 1.8-2 3.6-2.4-.7-2.7 1.5L14 22h-4l-.6-2.4-2.7-1.5-2.4.7-2-3.6L4 13.4v-2.8L2.3 8.8l2-3.6 2.4.7 2.7-1.5ZM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8"
      />
      <path d="M5 12h.01M12 12h.01M19 12h.01" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
    </Icon>
  );
}

const SPINNER_TICKS = [0, 1, 2, 3, 4, 5, 6, 7];

/** Eight ticks, fading around the circle. The skin turns it one tick at a time. */
export function SpinnerIcon(props: IconProps) {
  return (
    <StrokeIcon strokeWidth="2.2" {...props}>
      {SPINNER_TICKS.map((tick) => (
        <path key={tick} d="M12 3v4.200" opacity={(tick + 1) / 8} transform={`rotate(${tick * 45} 12 12)`} />
      ))}
    </StrokeIcon>
  );
}

/** A ring with an arrowhead, turning back or forward, and the seconds in the middle. */
export function SeekIcon({
  seconds,
  ...props
}: IconProps & {
  /** The seconds shown in the ring, with a negative number turning the arrow back. */
  seconds: number;
}) {
  const amount = Math.abs(seconds);
  return (
    <StrokeIcon viewBox="0 0 21 25" strokeWidth="1.7" {...props}>
      <g transform={seconds < 0 ? undefined : "matrix(-1 0 0 1 21 0)"}>
        <path d={SEEK_RING} />
        <path d={SEEK_ARROW} fill="currentColor" strokeWidth=".8" />
      </g>
      {amount === 10 ? (
        <g strokeWidth="1.45">
          <path d="M5.9 11.2 8 9.8v7" />
          <ellipse cx="13" cy="13.2" rx="2.15" ry="3.3" />
        </g>
      ) : (
        <text x="10.5" y="16" fontSize="9" fontWeight="600" textAnchor="middle" fill="currentColor" stroke="none">
          {amount}
        </text>
      )}
    </StrokeIcon>
  );
}

export function CaptionsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path
        data-icon="subtitles"
        display="none"
        fillRule="evenodd"
        d="M1 3h22v15h-8l-3 3-3-3H1ZM3 5v11h7l2 2 2-2h7V5ZM6 8h5v2H6Zm7 0h5v2h-5Zm-7 4h12v2H6Z"
      />
      <path
        fillRule="evenodd"
        d="M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM11 10a3 3 0 1 0 0 4l-1.3-1a1.4 1.4 0 1 1 0-2ZM17.5 10a3 3 0 1 0 0 4l-1.3-1a1.4 1.4 0 1 1 0-2Z"
      />
    </Icon>
  );
}

export function NextIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 5.600c0-1 1.100-1.600 1.900-1l8.100 5.900V5.500a1 1 0 1 1 2 0v13a1 1 0 1 1-2 0v-5l-8.100 5.900c-.8.600-1.900 0-1.900-1V5.600Z" />
    </Icon>
  );
}

export function PreviousIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19 5.600c0-1-1.100-1.600-1.900-1L9 10.500V5.500a1 1 0 1 0-2 0v13a1 1 0 1 0 2 0v-5l8.100 5.900c.8.600 1.900 0 1.900-1V5.600Z" />
    </Icon>
  );
}

export function AirPlayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 4a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h1.500l1.700-2H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-3.200l1.700 2H19a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H5Z" />
      <path d="M11.200 13.400c.4-.5 1.200-.5 1.600 0l4.300 5a1 1 0 0 1-.8 1.600H7.700a1 1 0 0 1-.8-1.600l4.300-5Z" />
    </Icon>
  );
}

export function CastIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 4a3 3 0 0 0-3 3v1.500a1 1 0 0 0 2 0V7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-5.500a1 1 0 1 0 0 2H19a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H5Z" />
      <path d="M3 11a1 1 0 0 0 0 2 6 6 0 0 1 6 6 1 1 0 1 0 2 0 8 8 0 0 0-8-8Zm0 4a1 1 0 1 0 0 2 2 2 0 0 1 2 2 1 1 0 1 0 2 0 4 4 0 0 0-4-4Zm0 3.200a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800Z" />
    </Icon>
  );
}
