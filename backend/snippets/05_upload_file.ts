/**
 * upload_file — store binary bytes in tenant storage and record metadata.
 * Capabilities: api, data-access, logging
 *
 * Writes with tf.documents.upload. Pass process_input.tenant_id to store the
 * file in a linked sibling workspace when this step runs in the owner workspace.
 */

const session = await requirePlatformBearer();
if (!session.ok) {
  return session.response;
}

const filename = String(process_input.filename ?? "").trim();
const contentBase64 = String(process_input.content_base64 ?? "").trim();

if (!filename) {
  return appError("VALIDATION_FAILED", "filename is required");
}
if (!contentBase64) {
  return appError("VALIDATION_FAILED", "content_base64 is required");
}

const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
const siblingTenantId = String(process_input.tenant_id ?? "").trim();

try {
  const uploaded = await tf.documents.upload({
    destination_path: FILES_PREFIX,
    filename: safeName,
    content_base64: contentBase64,
    ...(siblingTenantId ? { tenant_id: siblingTenantId } : {}),
  });
  const storagePath = String(uploaded.path ?? `${FILES_PREFIX}/${safeName}`);

  const meta = {
    filename: safeName,
    storage_path: storagePath,
    uploaded_by: String(session.user.user_id ?? session.user.id ?? ""),
    uploaded_at: tf.utils.nowIso(),
    size_bytes: Number(uploaded.bytes ?? 0),
  };

  if (typeof datapool !== "undefined" && datapool?.insert) {
    try {
      await datapool.insert(
        "app_model_files",
        meta,
        {
          auto_create_schema: true,
          schema_type: "structured",
          description: "App Model file metadata",
        }
      );
    } catch {
      tf.log("warn", "file metadata datapool insert skipped");
    }
  }

  return {
    success: true,
    data: {
      file: meta,
      written: true,
    },
    message: "File uploaded",
  };
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  return appError("FILE_UPLOAD_FAILED", "Failed to upload file", message);
}
