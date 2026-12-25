
const API_URL = import.meta.env.VITE_UPLOAD_API_URL;

export async function uploadToServerless(file) {
  // Step 1: Request a temporary S3 upload URL
  const response = await fetch(
    `${API_URL}/generate-upload-url`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        filename: file.name
      })
    }
  );

  if (!response.ok) {
    throw new Error("Could not generate upload URL");
  }

  const data = await response.json();

  // Step 2: Upload image directly to input S3 bucket
  const uploadResponse = await fetch(data.uploadUrl, {
    method: "PUT",
    body: file
  });

  if (!uploadResponse.ok) {
    throw new Error("Image upload to S3 failed");
  }

  return {
    message: "Image uploaded successfully",
    key: data.key
  };
}
