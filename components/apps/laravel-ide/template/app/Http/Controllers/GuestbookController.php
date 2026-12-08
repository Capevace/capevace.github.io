<?php

namespace App\Http\Controllers;

use App\Models\GuestbookEntry;
use Illuminate\Http\Request;

class GuestbookController extends Controller
{
    public function index()
    {
        return view('guestbook', [
            'entries' => GuestbookEntry::latest()->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:40'],
            'message' => ['required', 'string', 'min:3', 'max:500'],
        ]);

        GuestbookEntry::create($data);

        return redirect()->route('guestbook')->with('status', 'Thanks for signing!');
    }
}
