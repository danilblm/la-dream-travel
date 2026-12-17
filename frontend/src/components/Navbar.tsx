import { AppBar, Box, Button, Container, Toolbar, Typography } from "@mui/material";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import DashboardIcon from "@mui/icons-material/Dashboard";
import { Link, useLocation } from "react-router-dom";

const Navbar = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <AppBar position="sticky" elevation={0} sx={{ bgcolor: "primary.main" }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2 }}>
          <Box
            component={Link}
            to="/"
            sx={{ display: "flex", alignItems: "center", gap: 1, color: "inherit", textDecoration: "none", flexGrow: 1 }}
          >
            <FlightTakeoffIcon />
            <Typography variant="h6" fontWeight={700} noWrap>
              L.A Dream Travel
            </Typography>
          </Box>
          <Button
            color="inherit"
            component={Link}
            to={isAdmin ? "/" : "/admin"}
            startIcon={isAdmin ? <FlightTakeoffIcon /> : <DashboardIcon />}
            sx={{ textTransform: "none" }}
          >
            {isAdmin ? "Rechercher un vol" : "Espace agent"}
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
};

export default Navbar;
