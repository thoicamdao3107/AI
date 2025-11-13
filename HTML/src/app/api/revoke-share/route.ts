import { NextRequest, NextResponse } from 'next/server';
import { insforge } from '@/lib/insforge';

export async function POST(request: NextRequest) {
  const { fileId, userId } = await request.json();

  if (!fileId || !userId) {
    return NextResponse.json({ error: 'File ID and User ID are required' }, { status: 400 });
  }

  try {
    // 1. Fetch the shared file data to get the shared_file_key
    const { data: sharedFile, error: fetchError } = await insforge.database
      .from('shared_files')
      .select('*')
      .eq('file_id', fileId)
      .eq('user_id', userId) // Ensure ownership
      .single();

    if (fetchError || !sharedFile) {
      console.error('Shared file not found or unauthorized:', fetchError);
      return NextResponse.json({ error: 'Shared file not found or unauthorized' }, { status: 404 });
    }

    // 2. Delete from shared-files bucket
    const { error: storageError } = await insforge.storage
      .from('shared-files')
      .remove([sharedFile.shared_file_key]);

    if (storageError) {
      console.error('Error deleting from shared-files bucket:', storageError);
      return NextResponse.json({ error: storageError.message }, { status: 500 });
    }

    // 3. Delete from shared_files table
    const { error: dbError } = await insforge.database
      .from('shared_files')
      .delete()
      .eq('id', sharedFile.id);

    if (dbError) {
      console.error('Error deleting shared file data:', dbError);
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json({ message: 'Shared link revoked successfully' }, { status: 200 });
  } catch (error: any) {
    console.error('Unexpected error revoking shareable link:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
