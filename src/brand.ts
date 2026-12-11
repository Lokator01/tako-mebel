export const brand='TAKO';
export const contacts={
  leadEndpoint:import.meta.env.VITE_LEAD_ENDPOINT||(import.meta.env.DEV?'/api/leads':''),
  enable3D:import.meta.env.VITE_DISABLE_3D!=='1',
};
