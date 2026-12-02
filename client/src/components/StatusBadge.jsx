export default function StatusBadge({ status }) {
  const style = status?.toLowerCase().replaceAll(" ", "-") || "open";
  return <span className={`status-badge status-${style}`}>{status}</span>;
}