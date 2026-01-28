import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// We use the Service Role Key here to bypass RLS for *admin* tasks if needed, 
// BUT for simple history, we should actually verify the user's token and let RLS work.
// However, Supabase-JS in API routes without cookies is tricky.
// Easiest is to verify the JWT token passed in headers.

export async function POST(request: NextRequest) {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    // Create a client that uses the user's token so RLS policies apply!
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${token}` } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { origin, destination, departureDate, returnDate, searchParams } = body;

        const { error } = await supabase.from('search_history').insert({
            user_id: user.id,
            origin,
            destination,
            departure_date: departureDate,
            return_date: returnDate,
            search_params: searchParams
        });

        if (error) throw error;

        return NextResponse.json({ success: true });

    } catch (err: any) {
        console.error('Save history error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${token}` } }
    });

    try {
        const { data, error } = await supabase
            .from('search_history')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(10);

        if (error) throw error;

        return NextResponse.json(data);
    } catch (err: any) {
        console.error('Fetch history error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
