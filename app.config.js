/**
 * Extiende app.json. La ruta base de la web se toma de WEB_BASE_URL para poder publicar
 * en una subcarpeta (por ejemplo GitHub Pages: /regulando-emociones) o en la raíz ("").
 */
module.exports = ({ config }) => {
  const baseUrl = (process.env.WEB_BASE_URL ?? '').replace(/\/+$/, '');
  return {
    ...config,
    experiments: {
      ...(config.experiments ?? {}),
      ...(baseUrl ? { baseUrl } : {}),
    },
  };
};
