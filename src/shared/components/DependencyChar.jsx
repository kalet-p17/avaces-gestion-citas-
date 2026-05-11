import{
    Barchart,
    Bar,
    XAxis,
    YAxis,
    CarteslanGrid,
    Tooltip,
    ReposiveContainer,
    Call,
} from "recharts";

export function DependencyChar({ data }) {
    return (
        <div className="chart-container">
            <h3>Citas por Dependencia</h3>
            <ResponsiveContainer width="100%" height={300}>
                <Barchart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" name="total">
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} /> 
                    ))}
                </Bar>
            </Barchart>
        </ResponsiveContainer>
    </div>
    );
}