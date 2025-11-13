import { NextRequest, NextResponse } from 'next/server';
import { insforge } from '@/lib/insforge';

export async function POST(request: NextRequest) {
  const { fileId, userId } = await request.json();

  if (!fileId || !userId) {
    return NextResponse.json({ error: 'File ID and User ID are required' }, { status: 400 });
  }

  try {
    // 1. Fetch the original file data
    const { data: originalFile, error: fetchError } = await insforge.database
      .from('files')
      .select('*')
      .eq('id', fileId)
      .eq('user_id', userId) // Ensure ownership
      .single();

    if (fetchError || !originalFile) {
      console.error('Original file not found or unauthorized:', fetchError);
      return NextResponse.json({ error: 'Original file not found or unauthorized' }, { status: 404 });
    }

    // 2. Download the file from the private bucket
    const { data: blob, error: downloadError } = await insforge.storage
      .from('user-files')
      .download(originalFile.file_key);

    if (downloadError) {
      console.error('Error downloading file:', downloadError);
      return NextResponse.json({ error: downloadError.message }, { status: 500 });
    }

    // 3. Upload the file to the public shared-files bucket
    // Use a new key for the shared file to avoid conflicts and keep it clean
    const sharedFileKey = `shared/${originalFile.id}/${originalFile.file_name}`;
    const { data: uploadData, error: uploadError } = await insforge.storage
      .from('shared-files')
      .upload(sharedFileKey, blob, { upsert: true }); // upsert to overwrite if already exists

    if (uploadError) {
      console.error('Error uploading to shared-files bucket:', uploadError);
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // 4. Store shared file information in the database
    const { data: sharedFileData, error: dbError } = await insforge.database
      .from('shared_files')
      .upsert(
        {
          file_id: originalFile.id,
          user_id: userId,
          shared_file_key: uploadData.key,
          shared_file_url: uploadData.url,
        },
        { onConflict: 'file_id' }
      )
      .select()
      .single();

    if (dbError) {
      console.error('Error inserting shared file data:', dbError);
      // Optionally, delete the uploaded file from shared storage if database insertion fails
      await insforge.storage.from('shared-files').remove([uploadData.key]);
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json({ sharedUrl: sharedFileData.shared_file_url }, { status: 200 });
  } catch (error: any) {
    console.error('Unexpected error generating shareable link:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
