interface Stat {
  label: string
  value: number
  color: string
  bgColor: string
}

export default function StatsGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map(stat => (
        <div key={stat.label} className={`${stat.bgColor} rounded-xl p-4 text-center`}>
          <div className={`text-3xl font-bold ${stat.color}`}>{stat.value}</div>
          <div className="text-gray-600 text-sm mt-1">{stat.label}</div>
        </div>
      ))}
    </div>
  )
}
