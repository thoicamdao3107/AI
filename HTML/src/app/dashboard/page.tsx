'use client';

import { useSession } from '@/components/SessionProvider';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { signOut } from '@/lib/auth';
import { insforge } from '@/lib/insforge';

interface FileEntry {
  id: string;
  user_id: string;
  file_name: string;
  file_key: string;
  file_url: string;
  created_at: string;
  shared_url?: string; // Optional: for display if already shared
}

export default function DashboardPage() {
  const { user, isLoading } = useSession();
  const router = useRouter();
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharedLink, setSharedLink] = useState<string | null>(null);
  const [sharingFileId, setSharingFileId] = useState<string | null>(null);

  const fetchFiles = useCallback(async () => {
    if (!user?.id) return;
    try {
      const response = await fetch(`/api/files?userId=${user.id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch files');
      }
      const data = await response.json();

      // Fetch shared links for these files
      const fileIds = data.files.map((file: FileEntry) => file.id);
      const { data: sharedFiles, error: sharedFilesError } = await insforge.database
        .from('shared_files')
        .select('file_id, shared_file_url')
        .in('file_id', fileIds);

      if (sharedFilesError) {
        console.error('Error fetching shared files:', sharedFilesError);
        // Continue without shared links if there's an error
      }

      const sharedFilesMap = new Map(
        sharedFiles?.map((sf: { file_id: string; shared_file_url: string }) => [
          sf.file_id,
          sf.shared_file_url,
        ]) || []
      );

      const filesWithSharedLinks = data.files.map((file: FileEntry) => ({
        ...file,
        shared_url: sharedFilesMap.get(file.id),
      }));

      setFiles(filesWithSharedLinks);
    } catch (err: any) {
      console.error('Error fetching files:', err);
      setError(err.message);
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/login');
    } else if (user) {
      fetchFiles();

      const subscription = insforge.database
        .from('files')
        .on('INSERT', (payload) => {
          if (payload.new.user_id === user.id) {
            setFiles((prevFiles) => [payload.new as FileEntry, ...prevFiles]);
          }
        })
        .on('DELETE', (payload) => {
          if (payload.old.user_id === user.id) {
            setFiles((prevFiles) => prevFiles.filter((file) => file.id !== payload.old.id));
          }
        })
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [user, isLoading, router, fetchFiles]);

  const handleLogout = async () => {
    try {
      await signOut();
      router.push('/auth/login');
    } catch (err) {
      console.error('Logout failed:', err);
      setError((err as Error).message);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !user?.id) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('userId', user.id);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'File upload failed');
      }

      setSelectedFile(null);
      fetchFiles(); // Refresh the file list
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (fileId: string, fileKey: string) => {
    if (!user?.id) return;
    try {
      const response = await fetch(`/api/delete?fileId=${fileId}&fileKey=${fileKey}&userId=${user.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'File deletion failed');
      }
      fetchFiles(); // Refresh the file list
    } catch (err: any) {
      console.error('Delete error:', err);
      setError(err.message);
    }
  };

  const handleShare = async (fileId: string, fileName: string) => {
    if (!user?.id) return;
    setSharingFileId(fileId);
    setError(null);
    try {
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, userId: user.id, fileName }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate shareable link');
      }

      const data = await response.json();
      setFiles((prevFiles) =>
        prevFiles.map((file) =>
          file.id === fileId ? { ...file, shared_url: data.sharedUrl } : file
        )
      );
    } catch (err: any) {
      console.error('Share error:', err);
      setError(err.message);
    } finally {
      setSharingFileId(null);
    }
  };

  const handleRevokeShare = async (fileId: string) => {
    if (!user?.id) return;
    try {
      const response = await fetch('/api/revoke-share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, userId: user.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to revoke shareable link');
      }
      setFiles((prevFiles) =>
        prevFiles.map((file) => (file.id === fileId ? { ...file, shared_url: undefined } : file))
      );
    } catch (err: any) {
      console.error('Revoke share error:', err);
      setError(err.message);
    }
  };

  if (isLoading || !user) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>Welcome, {user.email}!</h1>
      <button onClick={handleLogout}>Logout</button>

      <h2>Upload File</h2>
      <form onSubmit={handleUpload}>
        <input type="file" onChange={handleFileChange} required />
        <button type="submit" disabled={!selectedFile || uploading}>
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </form>

      <h2>Your Files</h2>
      {files.length === 0 ? (
        <p>No files uploaded yet.</p>
      ) : (
        <ul>
          {files.map((file) => (
            <li key={file.id}>
              <a href={file.file_url} target="_blank" rel="noopener noreferrer">
                {file.file_name}
              </a>
              <span> (Uploaded: {new Date(file.created_at).toLocaleDateString()})</span>
              <button onClick={() => handleDelete(file.id, file.file_key)}>Delete</button>
              <button
                onClick={() => handleShare(file.id, file.file_name)}
                disabled={sharingFileId === file.id}
              >
                {sharingFileId === file.id ? 'Sharing...' : 'Share'}
              </button>
              {file.shared_url && (
                <div>
                  Shared Link: <input type="text" value={file.shared_url} readOnly />
                  <button onClick={() => navigator.clipboard.writeText(file.shared_url || '')}>Copy</button>
                  <button onClick={() => handleRevokeShare(file.id)}>Revoke Share</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
