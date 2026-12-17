function LocationTabs({ tabs, activeKey, onSelect }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey
        return (
          <button
            key={tab.key}
            onClick={() => onSelect(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap border transition-colors ${
              isActive
                ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600'
            }`}
          >
            {tab.dotClass && <span className={`w-2 h-2 rounded-full ${tab.dotClass}`} />}
            {tab.label}
            {tab.count > 1 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                isActive ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
              }`}>
                ×{tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default LocationTabs
