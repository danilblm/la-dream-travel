import { Box, Container, Grid, Stack, Typography } from "@mui/material";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import { useNavigate } from "react-router-dom";
import SearchForm from "../components/SearchForm";
import { useBooking } from "../context/Booking/BookingContext";
import { SearchParams } from "../types/Flight";

const ADVANTAGES = [
  { icon: <CompareArrowsIcon />, title: "Plusieurs fournisseurs comparés", text: "Les meilleurs tarifs du moment, triés du moins cher au plus cher." },
  { icon: <VerifiedUserIcon />, title: "Prix garanti au paiement", text: "Le tarif est revérifié avant tout paiement : jamais de mauvaise surprise." },
  { icon: <SupportAgentIcon />, title: "Une vraie agence", text: "Nos conseillers vous accompagnent avant, pendant et après votre voyage." },
];

const HomePage = () => {
  const navigate = useNavigate();
  const { searchParams, setSearchParams, resetBooking } = useBooking();

  const handleSearch = (params: SearchParams) => {
    resetBooking();
    setSearchParams(params);
    navigate("/results");
  };

  return (
    <Box>
      <Box
        sx={{
          background: "linear-gradient(135deg, #0b5d6b 0%, #127c8c 55%, #f29f58 140%)",
          color: "white",
          pt: { xs: 5, md: 9 },
          pb: { xs: 12, md: 14 },
        }}
      >
        <Container maxWidth="lg">
          <Typography variant="h3" fontWeight={800} sx={{ fontSize: { xs: 32, md: 48 } }}>
            Où rêvez-vous d'aller ?
          </Typography>
          <Typography variant="h6" sx={{ opacity: 0.9, mt: 1, fontWeight: 400 }}>
            Comparez les vols de plusieurs fournisseurs et réservez en quelques minutes, sans créer de compte.
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: { xs: -9, md: -10 } }}>
        <SearchForm initialValues={searchParams} onSearch={handleSearch} />

        <Grid container spacing={3} sx={{ my: 5 }}>
          {ADVANTAGES.map((a) => (
            <Grid item xs={12} md={4} key={a.title}>
              <Stack direction="row" spacing={2}>
                <Box sx={{ color: "primary.main", mt: 0.3 }}>{a.icon}</Box>
                <Box>
                  <Typography fontWeight={700}>{a.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {a.text}
                  </Typography>
                </Box>
              </Stack>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

export default HomePage;
