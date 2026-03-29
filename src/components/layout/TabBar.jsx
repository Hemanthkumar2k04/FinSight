const TabBar = ({ activeTab, setActiveTab }) => {
  return (
    <div className="flex items-center gap-6 border-b-2 border-black mb-6 mt-4">
      <button
        onClick={() => setActiveTab("portfolio")}
        className={`px-2 py-4 text-sm font-bold uppercase tracking-wider transition-colors relative ${
          activeTab === "portfolio"
            ? "text-black"
            : "text-gray-400 hover:text-black"
        }`}
      >
        Portfolio X-Ray
        {activeTab === "portfolio" && (
          <div className="absolute -bottom-[2px] left-0 w-full h-[4px] bg-emerald-500" />
        )}
      </button>

      <button
        onClick={() => setActiveTab("tax")}
        className={`px-2 py-4 text-sm font-bold uppercase tracking-wider transition-colors relative ${
          activeTab === "tax"
            ? "text-black"
            : "text-gray-400 hover:text-black"
        }`}
      >
        Tax Wizard
        {activeTab === "tax" && (
          <div className="absolute -bottom-[2px] left-0 w-full h-[4px] bg-emerald-500" />
        )}
      </button>
    </div>
  );
};

export default TabBar;
