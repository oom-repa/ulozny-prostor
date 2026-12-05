/** Povinná věta ze zadání: platba a předání probíhají mimo appku. */
export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ${className}`}>
      Platbu a předání si strany domlouvají mezi sebou; provozovatel neručí za uskladněné věci.
    </p>
  );
}
