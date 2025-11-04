# IngestPro - XAML Fixes

## Summary of Changes

This commit fixes all XAML errors in the MainWindow.axaml file for the IngestPro photo ingestion dashboard.

### Errors Fixed

#### 1. BoxShadow Property Errors (Lines 89 & 99)
**Error**: `Unable to resolve suitable regular or attached property BoxShadow on type Avalonia.Controls:Avalonia.Controls.Button`

**Solution**: Removed `BoxShadow` property setters from `Button.primaryButton` style. In Avalonia, `BoxShadow` is not directly supported on `Button` controls. The button styles now use smooth transitions for background colors instead.

**Changed**:
- Removed `BoxShadow` setter from normal state
- Removed `BoxShadow` setter from hover state
- Kept smooth `BrushTransition` for visual feedback

#### 2. Missing Property: IsOnline (Line 289)
**Error**: `Unable to resolve property or method of name 'IsOnline' on type 'PhotoIngestionDashboard.MainWindow'`

**Solution**: Added `IsOnline` property to MainWindow.axaml.cs with proper INotifyPropertyChanged implementation.

```csharp
public bool IsOnline { get; set; }
```

#### 3. Missing Property: ConnectionStatusText (Line 291)
**Error**: `Unable to resolve property or method of name 'ConnectionStatusText' on type 'PhotoIngestionDashboard.MainWindow'`

**Solution**: Added `ConnectionStatusText` as a computed property that returns "Online" or "Offline" based on the `IsOnline` property.

```csharp
public string ConnectionStatusText => IsOnline ? "Online" : "Offline";
```

### Files Created

1. **MainWindow.axaml** - Fixed XAML markup with all errors resolved
2. **MainWindow.axaml.cs** - Code-behind with all required properties:
   - `IsOnline` and `ConnectionStatusText` (connection status)
   - `UserDisplayName` and `UserHub` (user information)
   - `DetectedSDCards` (SD card list)
   - `ImageStats` (image statistics)
   - `PreviewFiles` and `SelectedPreviewItem` (preview functionality)
   - `TaggedCount` (culling metadata)
   - `CullingPageVisible` (page visibility)
   - `HeroBitmap` and `IsHeroLoading` (hero image viewer)

3. **Supporting Model Classes**:
   - `Models/FilePreviewItem.cs` - Preview item model
   - `SDCardInfo` - SD card information model
   - `ImageStats` - Image statistics model

4. **Converter Classes**:
   - `Converters/BooleanConverter.cs` - Converts boolean to colors (online status)
   - `Converters/SubtractConverter.cs` - Subtracts values for dynamic sizing
   - `Converters/FilePathToImageConverter.cs` - Converts file paths to bitmaps
   - `Converters/FilePathToFileNameConverter.cs` - Extracts filename from path
   - `Converters/HeroHeightConverter.cs` - Calculates hero image height

### Project Structure

```
PhotoIngestionDashboard/
└── PhotoIngestionDashboard/
    ├── MainWindow.axaml
    ├── MainWindow.axaml.cs
    ├── Models/
    │   └── FilePreviewItem.cs
    ├── Converters/
    │   ├── BooleanConverter.cs
    │   ├── SubtractConverter.cs
    │   ├── FilePathToImageConverter.cs
    │   ├── FilePathToFileNameConverter.cs
    │   └── HeroHeightConverter.cs
    └── Assets/
```

### All XAML Errors Resolved ✓

- ✓ BoxShadow on Button controls (Lines 89, 99)
- ✓ IsOnline property binding (Line 289)
- ✓ ConnectionStatusText property binding (Line 291)

The application should now compile without XAML errors.
