import { BrowserRouter, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import BookingProvider from "./context/Booking/BookingProvider";
import HomePage from "./pages/HomePage";
import ResultsPage from "./pages/ResultsPage";
import TravelersPage from "./pages/TravelersPage";
import PaymentPage from "./pages/PaymentPage";
import ConfirmationPage from "./pages/ConfirmationPage";
import AdminPage from "./pages/AdminPage";

function App() {
  return (
    <BookingProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Navbar />
        <Routes>
          {/* Exercice 1 : parcours de réservation (5 étapes) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/booking/travelers" element={<TravelersPage />} />
          <Route path="/booking/payment" element={<PaymentPage />} />
          <Route path="/booking/confirmation/:reference" element={<ConfirmationPage />} />

          {/* Exercice 2 : espace agent */}
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </BrowserRouter>
    </BookingProvider>
  );
}

export default App;
