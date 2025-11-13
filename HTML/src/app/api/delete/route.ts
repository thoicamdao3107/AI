import { NextRequest, NextResponse } from 'next/server';
import { insforge } from '@/lib/insforge';

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fileId = searchParams.get('fileId');
  const fileKey = searchParams.get('fileKey');
  const userId = searchParams.get('userId');

  if (!fileId || !fileKey || !userId) {
    return NextResponse.json({ error: 'File ID, File Key, and User ID are required' }, { status: 400 });
  }

  try {
    // Verify ownership before deleting
    const { data: existingFile, error: fetchError } = await insforge.database
      .from('files')
      .select('id')
      .eq('id', fileId)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingFile) {
      console.error('File not found or not owned by user:', fetchError);
      return NextResponse.json({ error: 'File not found or unauthorized' }, { status: 404 });
    }

    // Delete file from InsForge Storage
    const { error: storageError } = await insforge.storage.from('user-files').remove([fileKey]);

    if (storageError) {
      console.error('InsForge Storage Deletion Error:', storageError);
      return NextResponse.json({ error: storageError.message }, { status: 500 });
    }

    // Delete file metadata from the database
    const { error: dbError } = await insforge.database
      .from('files')
      .delete()
      .eq('id', fileId);

    if (dbError) {
      console.error('InsForge Database Deletion Error:', dbError);
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json({ message: 'File deleted successfully' }, { status: 200 });
  } catch (error: any) {
    console.error('Unexpected error during file deletion:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
