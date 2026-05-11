import{
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";

export function MonthlyTrendChart({ data }) {
    return (
        <div className="chart-container">
            <h3>Tendencia Mensual</h3>
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                    type="monotone" 
                    dataKey="total" 
                    stroke="#39A900" 
                    name="Total" 
                    strokewidth={2} 
                    />
                    <Line
                    type="monotone"
                    datakey= "cmpleted"
                    stroke="#22c55e"
                    name="completadas"
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}