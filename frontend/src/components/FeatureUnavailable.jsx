export default function FeatureUnavailable({ title, children }) {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight">{title}</h1>
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15">
        <p className="text-sm text-[#780000]/80">{children}</p>
      </div>
    </div>
  );
}
