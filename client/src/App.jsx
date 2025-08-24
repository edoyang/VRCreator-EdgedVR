import "./App.css";
import EnvironmentEdit from "./components/EnvironmentEdit";
import EnvironmentGeneration from "./components/EnvironmentGeneration";
import MeshyAI from "./components/MeshyAI";
import { Link, Route, Routes } from "react-router";

const App = () => {
  return (
    <>
      <header>
        <Link to="/">Meshy AI</Link>
        <Link to="/environment">Environment generation</Link>
        <Link to="/environment/edit">Edit Environment</Link>
      </header>
      <Routes>
        <Route path="/" Component={MeshyAI} />
        <Route path="/environment" Component={EnvironmentGeneration} />
        <Route path="/environment/edit" Component={EnvironmentEdit} />

        <Route path="*" element={<h1>Page not found</h1>} />
      </Routes>
    </>
  );
};

export default App;
