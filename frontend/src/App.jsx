import React, { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [districts, setDistricts] = useState([]);

  useEffect(() => {
    axios.get("http://localhost:5000/api/districts")
      .then(res => setDistricts(res.data))
      .catch(err => console.error("Error fetching data:", err));
  }, []);

  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <h1>MGNREGA Dashboard</h1>
      {districts.length > 0 ? (
        <ul style={{ listStyle: "none" }}>
          {districts.map((d, i) => (
            <li key={i}>{d.name}</li>
          ))}
        </ul>
      ) : (
        <p>Loading data or backend unavailable...</p>
      )}
    </div>
  );
}

export default App;
