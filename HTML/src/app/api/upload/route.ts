import { NextRequest, NextResponse } from 'next/server';
import { insforge } from '@/lib/insforge';

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file') as File;
  const userId = formData.get('userId') as string;

  if (!file || !userId) {
    return NextResponse.json({ error: 'File and User ID are required' }, { status: 400 });
  }

  try {
    // Upload file to InsForge Storage
    const { data: uploadData, error: uploadError } = await insforge.storage
      .from('user-files')
      .upload(`${userId}/${file.name}`, file);

    if (uploadError) {
      console.error('InsForge Storage Upload Error:', uploadError);
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // Store file metadata in the database
    const { data: fileData, error: dbError } = await insforge.database
      .from('files')
      .insert({
        user_id: userId,
        file_name: file.name,
        file_key: uploadData.key, // Use the key returned by InsForge Storage
        file_url: uploadData.url, // Use the URL returned by InsForge Storage
      })
      .select()
      .single();

    if (dbError) {
      console.error('InsForge Database Insert Error:', dbError);
      // Optionally, delete the uploaded file from storage if database insertion fails
      await insforge.storage.from('user-files').remove([uploadData.key]);
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    return NextResponse.json({ message: 'File uploaded successfully', file: fileData }, { status: 201 });
  } catch (error: any) {
    console.error('Unexpected error during file upload:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
