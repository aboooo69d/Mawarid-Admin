import React, { useEffect, useState } from 'react';
import { usersApi } from '@/api/users.api';
import type { ConsumerInfo, UserFileType, UserImage } from '@/types/api';
import { getErrorCode, getErrorMessage } from '@/utils/errors';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';

interface ResolvedFile {
  src: string;
  contentType: string;
  size?: number;
  isBlobUrl: boolean;
}

interface SingleDocumentCardProps {
  userId: string;
  fileType: UserFileType;
  label: string;
  hasFile: boolean;
  inlineImage?: UserImage;
}

const SingleDocumentCard: React.FC<SingleDocumentCardProps> = ({
  userId,
  fileType,
  label,
  hasFile,
  inlineImage,
}) => {
  const [file, setFile] = useState<ResolvedFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadSeed, setReloadSeed] = useState(0);

  useEffect(() => {
    if (inlineImage) {
      setFile({
        src: inlineImage.data_uri,
        contentType: inlineImage.content_type,
        size: inlineImage.size,
        isBlobUrl: false,
      });
      setError(null);
      setLoading(false);
      return;
    }

    if (!hasFile) {
      setFile(null);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    let createdBlobUrl: string | null = null;
    setLoading(true);
    setError(null);

    usersApi
      .fileBlobUrl(userId, fileType)
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.url);
          return;
        }
        createdBlobUrl = res.url;
        setFile({
          src: res.url,
          contentType: res.contentType,
          size: res.size,
          isBlobUrl: true,
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const code = getErrorCode(err);
        if (code === 1404) {
          setError('لا يوجد ملف مرفوع لهذا المستخدم');
        } else {
          setError(getErrorMessage(err, 'تعذر فك تشفير أو تحميل الملف'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [userId, fileType, hasFile, inlineImage, reloadSeed]);

  if (!hasFile && !inlineImage) {
    return (
      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-500 flex items-center justify-between">
        <span>{label}</span>
        <span>غير مرفق</span>
      </div>
    );
  }

  const isPdf = file?.contentType?.includes('pdf');
  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
          {isPdf ? (
            <FileText className="w-4 h-4 text-indigo-400" />
          ) : (
            <ImageIcon className="w-4 h-4 text-emerald-400" />
          )}
          <span>{label}</span>
          {file?.size ? (
            <span className="text-[10px] font-mono text-slate-500">({formatSize(file.size)})</span>
          ) : null}
        </div>

        {file && (
          <div className="flex items-center gap-1.5">
            <a
              href={file.src}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>فتح</span>
            </a>
            <a
              href={file.src}
              download={`${userId}-${fileType}`}
              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
            >
              <Download className="w-3 h-3" />
              <span>تنزيل</span>
            </a>
          </div>
        )}
      </div>

      {loading && (
        <div className="h-44 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col items-center justify-center gap-2 text-xs text-slate-400 animate-pulse">
          <div className="w-5 h-5 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
          <span>جاري فك تشفير وتحميل المستند...</span>
        </div>
      )}

      {!loading && error && (
        <div className="p-3 rounded-xl bg-red-950/30 border border-red-800/40 flex items-center justify-between gap-2 text-xs text-red-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadSeed((s) => s + 1)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>إعادة</span>
          </button>
        </div>
      )}

      {!loading && !error && file && (
        <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950 flex items-center justify-center">
          {isPdf ? (
            <iframe
              src={file.src}
              title={label}
              className="w-full h-72 border-0 bg-slate-900"
            />
          ) : (
            <img
              src={file.src}
              alt={label}
              className="max-h-64 w-auto object-contain p-2"
            />
          )}
        </div>
      )}
    </div>
  );
};

interface UserDocumentsProps {
  userId: string;
  consumer: ConsumerInfo;
  inlineImages?: {
    id_image?: UserImage;
    business_file?: UserImage;
  };
}

export const UserDocuments: React.FC<UserDocumentsProps> = ({
  userId,
  consumer,
  inlineImages,
}) => {
  const hasIdImage = Boolean(consumer.id_image_url || consumer.id_image || inlineImages?.id_image);
  const hasBusinessFile = Boolean(
    consumer.business_file_url || consumer.business_file || inlineImages?.business_file,
  );

  return (
    <div className="space-y-3 pt-2">
      <h5 className="text-xs font-bold text-slate-300">الوثائق والمرفقات المشفرة (Decrypted Files)</h5>
      <div className="grid grid-cols-1 gap-3">
        <SingleDocumentCard
          userId={userId}
          fileType="id_image"
          label="صورة وثيقة الهوية الوطنية"
          hasFile={hasIdImage}
          inlineImage={inlineImages?.id_image}
        />
        {(consumer.is_business || hasBusinessFile) && (
          <SingleDocumentCard
            userId={userId}
            fileType="business_file"
            label="ملف السجل التجاري / ترخيص النشاط"
            hasFile={hasBusinessFile}
            inlineImage={inlineImages?.business_file}
          />
        )}
      </div>
    </div>
  );
};
