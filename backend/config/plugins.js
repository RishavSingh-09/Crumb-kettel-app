const fs = require('fs');
const path = require('path');

module.exports = ({ env }) => {
  // On AWS: when AWS_BUCKET is set, uploads go to S3 (credentials come from the pod's IAM role)
  // and are served through CloudFront under /media/*.
  if (env('AWS_BUCKET')) {
    return {
      upload: {
        config: {
          provider: 'aws-s3',
          providerOptions: {
            baseUrl: env('CDN_URL'),
            rootPath: 'media',
            s3Options: {
              region: env('AWS_REGION'),
              params: { ACL: null, Bucket: env('AWS_BUCKET') },
            },
          },
          actionOptions: { upload: {}, uploadStream: {}, delete: {} },
        },
      },
    };
  }

  // Locally: files go to public/uploads, which Strapi needs to exist before it starts.
  try {
    fs.mkdirSync(path.join(__dirname, '..', 'public', 'uploads'), { recursive: true });
  } catch (e) {}
  return {};
};
