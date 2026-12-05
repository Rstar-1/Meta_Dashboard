import { BrowserRouter } from "react-router-dom";
import AppRoutes from "../routes/index";
import { ToastContainer } from "../components/common/Toast";

const App = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
      <ToastContainer />
    </BrowserRouter>
  );
};

export default App;
