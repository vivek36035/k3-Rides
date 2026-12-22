const { v2: cloudinary } = require('cloudinary');

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret };
}

async function uploadSingleDoc(dataUri, label) {
  if (!dataUri || typeof dataUri !== 'string' || !dataUri.startsWith('data:image/')) {
    return dataUri || '';
  }
  const cfg = getCloudinaryConfig();
  if (!cfg) return dataUri; // Fallback to Base64 if Cloudinary keys aren't set yet

  cloudinary.config(cfg);
  const result = await cloudinary.uploader.upload(dataUri, {
    folder: 'k3rides/kyc',
    public_id: `${label}-${Date.now()}`,
    resource_type: 'image',
  });
  return result.secure_url;
}

async function uploadKycDocuments(documents = {}) {
  const [aadhaarPreview, licensePreview, rcPreview] = await Promise.all([
    uploadSingleDoc(documents.aadhaarPreview, 'aadhaar'),
    uploadSingleDoc(documents.licensePreview, 'license'),
    uploadSingleDoc(documents.rcPreview, 'rc'),
  ]);

  return {
    aadhaarFileName: documents.aadhaarFileName || '',
    licenseFileName: documents.licenseFileName || '',
    rcFileName: documents.rcFileName || '',
    aadhaarPreview,
    licensePreview,
    rcPreview,
  };
}

module.exports = { getCloudinaryConfig, uploadKycDocuments };
