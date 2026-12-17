import { Step, StepLabel, Stepper, useMediaQuery, useTheme } from "@mui/material";

// Le parcours fait 5 étapes maximum (exigence de l'énoncé)
const STEPS = ["Recherche", "Choix du vol", "Voyageurs", "Vérification & paiement", "Confirmation"];

const BookingStepper = ({ activeStep }: { activeStep: number }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
      {STEPS.map((label, index) => (
        <Step key={label}>
          {/* Sur mobile on n'affiche que le libellé de l'étape en cours */}
          <StepLabel>{!isMobile || index === activeStep ? label : ""}</StepLabel>
        </Step>
      ))}
    </Stepper>
  );
};

export default BookingStepper;
