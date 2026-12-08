<?php

namespace App\Http\Controllers;

use App\Models\Package;
use Illuminate\Http\Request;

class PackageController extends Controller
{
    public function index(Request $request)
    {
        $packages = Package::query()
            ->when($request->query('q'), fn ($query, $q) => $query
                ->where('name', 'like', "%{$q}%")
                ->orWhere('description', 'like', "%{$q}%"))
            ->when($request->query('tech'), fn ($query, $tech) => $query
                ->where('technology', 'like', "%{$tech}%"))
            ->orderByDesc('stars')
            ->orderBy('name')
            ->get();

        return view('packages.index', [
            'packages' => $packages,
            'technologies' => ['PHP', 'Laravel', 'Livewire', 'Pest', 'Machine Learning'],
        ]);
    }

    public function create()
    {
        return view('packages.create', ['package' => new Package(['type' => 'Library', 'technology' => 'PHP, Laravel'])]);
    }

    public function store(Request $request)
    {
        $package = Package::create($this->validated($request));

        return redirect()->route('packages.show', $package)->with('status', "Created {$package->name}.");
    }

    public function show(Package $package)
    {
        return view('packages.show', ['package' => $package]);
    }

    public function edit(Package $package)
    {
        return view('packages.edit', ['package' => $package]);
    }

    public function update(Request $request, Package $package)
    {
        $package->update($this->validated($request, $package));

        return redirect()->route('packages.show', $package)->with('status', 'Saved.');
    }

    public function destroy(Package $package)
    {
        $package->delete();

        return redirect()->route('packages.index')->with('status', "Deleted {$package->name}.");
    }

    private function validated(Request $request, ?Package $package = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:packages,name'.($package ? ",{$package->id}" : '')],
            'type' => ['required', 'in:Library,Tool,App,Experiment,Research,WordPress Plugin'],
            'technology' => ['required', 'string', 'max:120'],
            'description' => ['required', 'string', 'max:600'],
            'github_url' => ['nullable', 'url'],
            'install' => ['nullable', 'string', 'max:120'],
            'stars' => ['nullable', 'integer', 'min:0'],
        ]);
    }
}
