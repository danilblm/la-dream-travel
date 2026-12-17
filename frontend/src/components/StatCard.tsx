import { ReactNode } from "react";
import { Box, Paper, Typography } from "@mui/material";

interface Props {
  label: string;
  value: string;
  icon: ReactNode;
  color: string; // couleur du thème MUI, ex: "success.main"
  caption?: string;
}

const StatCard = ({ label, value, icon, color, caption }: Props) => (
  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, display: "flex", gap: 2, alignItems: "center" }}>
    <Box sx={{ color, bgcolor: "grey.100", borderRadius: 2, p: 1.2, display: "flex" }}>{icon}</Box>
    <Box>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h5" fontWeight={700}>
        {value}
      </Typography>
      {caption && (
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      )}
    </Box>
  </Paper>
);

export default StatCard;
