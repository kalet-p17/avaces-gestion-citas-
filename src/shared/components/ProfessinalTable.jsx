export function ProfessionalTable({ data }) {
  return (
    <div className="table-container">
      <h3>Top Profesionales</h3>

      <table className="professional-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Nombre</th>
            <th>Total Citas</th>
            <th>Completadas</th>
            <th>Eficiencia</th>
          </tr>
        </thead>

        <tbody>
          {data.map((prof, index) => {
            const efficiency =
              prof.total_count > 0
                ? Math.round((prof.completed_count / prof.total_count) * 100)
                : 0;
                      return (
              <tr key={prof.professional_id}>
                <td>{index + 1}</td>
                <td>{prof.full_name}</td>
                <td>{prof.total_count}</td>
                <td>{prof.completed_count}</td>

                <td>
                  <div className="efficiency-bar">
                    <div
                      className="efficiency-fill"
                      style={{
                        width: `${efficiency}%`,
                        background: efficiency > 80 ? "#22c55e" : "#f59e0b",
                      }}
                    />
                    <span>{efficiency}%</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}      