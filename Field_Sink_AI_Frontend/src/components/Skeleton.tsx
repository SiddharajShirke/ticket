export function Skeleton({ width = '100%', height = 14, radius = 8 }: { width?: number | string; height?: number | string; radius?: number }) {
  return <span className="fs-skeleton" aria-hidden="true" style={{ display: 'block', width, height, borderRadius: radius }} />;
}
