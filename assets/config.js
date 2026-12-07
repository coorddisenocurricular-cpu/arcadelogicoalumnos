/* =====================================================================
   ARCADE LÓGICO UVP · configuración (el ÚNICO archivo que hay que tocar)
   ---------------------------------------------------------------------
   1) Pega aquí la URL /exec de tu implementación de Apps Script.
      Mientras diga PEGA_AQUI..., el sitio funciona en MODO DEMO:
      todo se guarda solo en este navegador (sirve para probar y presentar).
   2) No pongas aquí contraseñas ni claves: cualquiera puede ver este archivo.
      La clave del panel de administración vive en la hoja (pestaña Config).
   ===================================================================== */
window.ARCADE_CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzoHDe5hQj5vLWir48E1h76uBg5ff4tjULc_EVX7j10y4xMRzccbMWhCXnUVKwHY5nD/exec",

  nombre: "Arcade Lógico UVP",
  materia: "Lógica",
  generacion: "Otoño 2026",
  institucion: "Universidad del Valle de Puebla",

  // Si es true, se pide iniciar sesión antes de jugar. Si es false, se puede
  // jugar como invitado y el progreso queda solo en el navegador.
  exigirSesion: false
};
