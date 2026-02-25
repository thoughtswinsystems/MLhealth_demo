export default function PageLoader() {
  return (
    <div
      className="fixed top-0 left-0 right-0 bottom-0 flex items-center justify-center z-50"
      style={{ backgroundColor: "#22d3ee" }}
    >
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white" />
    </div>
  );
}
