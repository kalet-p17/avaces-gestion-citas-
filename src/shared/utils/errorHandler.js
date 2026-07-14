import { toast } from "sonner";

export function handleSupabaseError(error, customMessage = null) {
  console.error("Supabase error:", error);

  const message = customMessage || getErrorMessage(error);
  toast.error(message);
  return message;
}

function getErrorMessage(error) {
  if (!error) return "Error desconocido";

  if (error.message?.includes("permission denied")) {
    return "No tienes permisos para realizar esta acción";
  }

  if (error.message?.includes("row-level security")) {
    return "No tienes permisos para acceder a estos datos";
  }

  if (error.message?.includes("duplicate key")) {
    return "Ya existe un registro con estos datos";
  }

  if (error.message?.includes("foreign key")) {
    return "Referencia inválida. Verifica los datos ingresados";
  }

  if (error.message?.includes("not found")) {
    return "Registro no encontrado";
  }

  if (error.code === "PGRST116") {
    return "Registro no encontrado";
  }

  if (error.message?.includes("Failed to fetch")) {
    return "Error de conexión. Verifica tu internet";
  }

  return error.message || "Error al procesar la solicitud";
}

export function getSuccessMessage(action) {
  const messages = {
    create: "Registro creado correctamente",
    update: "Registro actualizado correctamente",
    delete: "Registro eliminado correctamente",
    fetch: "Datos cargados correctamente",
  };
  return messages[action] || "Operación exitosa";
}

export function showSuccessToast(action) {
  toast.success(getSuccessMessage(action));
}

export function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}
