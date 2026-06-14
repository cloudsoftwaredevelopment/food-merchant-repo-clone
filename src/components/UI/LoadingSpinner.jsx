/**
 * Centered loading spinner.
 * color prop: Tailwind color token, e.g. 'orange', 'violet', 'green' (default: 'orange')
 */
export default function LoadingSpinner({ color = 'orange', className = '' }) {
  return (
    <div className={`flex justify-center py-16 ${className}`}>
      <div className="relative">
        <div className={`w-10 h-10 border-4 border-${color}-100 rounded-full`}></div>
        <div className={`w-10 h-10 border-4 border-${color}-600 rounded-full border-t-transparent animate-spin absolute top-0 left-0`}></div>
      </div>
    </div>
  );
}
