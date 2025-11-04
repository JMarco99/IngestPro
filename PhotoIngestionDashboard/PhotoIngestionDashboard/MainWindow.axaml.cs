using Avalonia.Controls;
using Avalonia.Interactivity;
using Avalonia.Media;
using Avalonia.Media.Imaging;
using System;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using PhotoIngestionDashboard.Models;

namespace PhotoIngestionDashboard
{
    public partial class MainWindow : Window, INotifyPropertyChanged
    {
        // INotifyPropertyChanged implementation
        public new event PropertyChangedEventHandler? PropertyChanged;

        protected virtual void OnPropertyChanged([CallerMemberName] string? propertyName = null)
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }

        protected bool SetField<T>(ref T field, T value, [CallerMemberName] string? propertyName = null)
        {
            if (Equals(field, value)) return false;
            field = value;
            OnPropertyChanged(propertyName);
            return true;
        }

        // Connection status properties
        private bool _isOnline;
        public bool IsOnline
        {
            get => _isOnline;
            set
            {
                if (SetField(ref _isOnline, value))
                {
                    OnPropertyChanged(nameof(ConnectionStatusText));
                }
            }
        }

        public string ConnectionStatusText => IsOnline ? "Online" : "Offline";

        // User information
        private string _userDisplayName = "User";
        public string UserDisplayName
        {
            get => _userDisplayName;
            set => SetField(ref _userDisplayName, value);
        }

        private string _userHub = "Unknown";
        public string UserHub
        {
            get => _userHub;
            set => SetField(ref _userHub, value);
        }

        // SD Card information
        private ObservableCollection<SDCardInfo> _detectedSDCards = new();
        public ObservableCollection<SDCardInfo> DetectedSDCards
        {
            get => _detectedSDCards;
            set => SetField(ref _detectedSDCards, value);
        }

        // Image statistics
        private ImageStats _imageStats = new();
        public ImageStats ImageStats
        {
            get => _imageStats;
            set => SetField(ref _imageStats, value);
        }

        // Preview files
        private ObservableCollection<FilePreviewItem> _previewFiles = new();
        public ObservableCollection<FilePreviewItem> PreviewFiles
        {
            get => _previewFiles;
            set => SetField(ref _previewFiles, value);
        }

        private FilePreviewItem? _selectedPreviewItem;
        public FilePreviewItem? SelectedPreviewItem
        {
            get => _selectedPreviewItem;
            set => SetField(ref _selectedPreviewItem, value);
        }

        // Tagged count
        private int _taggedCount;
        public int TaggedCount
        {
            get => _taggedCount;
            set => SetField(ref _taggedCount, value);
        }

        // Page visibility
        private bool _cullingPageVisible;
        public bool CullingPageVisible
        {
            get => _cullingPageVisible;
            set => SetField(ref _cullingPageVisible, value);
        }

        // Hero image
        private Bitmap? _heroBitmap;
        public Bitmap? HeroBitmap
        {
            get => _heroBitmap;
            set => SetField(ref _heroBitmap, value);
        }

        private bool _isHeroLoading;
        public bool IsHeroLoading
        {
            get => _isHeroLoading;
            set => SetField(ref _isHeroLoading, value);
        }

        public MainWindow()
        {
            InitializeComponent();
            InitializeDefaultValues();
        }

        private void InitializeDefaultValues()
        {
            IsOnline = false;
            UserDisplayName = "Guest";
            UserHub = "Default Hub";
            ImageStats = new ImageStats { Total = 0, Selected = 0 };
            DetectedSDCards = new ObservableCollection<SDCardInfo>();
            PreviewFiles = new ObservableCollection<FilePreviewItem>();
            CullingPageVisible = false;
        }

        // Event handler stub for thumbnail container
        private void ThumbnailContainer_AttachedToVisualTree(object? sender, Avalonia.VisualTreeAttachmentEventArgs e)
        {
            // This event handler is referenced in XAML
            // Implement thumbnail loading logic here if needed
        }
    }

    // Supporting classes for data binding
    public class SDCardInfo : INotifyPropertyChanged
    {
        private bool _isSelected;
        private bool _isBackup;
        private string _path = string.Empty;

        public bool IsSelected
        {
            get => _isSelected;
            set
            {
                _isSelected = value;
                OnPropertyChanged();
            }
        }

        public bool IsBackup
        {
            get => _isBackup;
            set
            {
                _isBackup = value;
                OnPropertyChanged();
            }
        }

        public string Path
        {
            get => _path;
            set
            {
                _path = value;
                OnPropertyChanged();
            }
        }

        public event PropertyChangedEventHandler? PropertyChanged;

        protected virtual void OnPropertyChanged([CallerMemberName] string? propertyName = null)
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }

    public class ImageStats : INotifyPropertyChanged
    {
        private int _total;
        private int _selected;

        public int Total
        {
            get => _total;
            set
            {
                _total = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(DisplayText));
            }
        }

        public int Selected
        {
            get => _selected;
            set
            {
                _selected = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(DisplayText));
            }
        }

        public string DisplayText => $"{Total} images";

        public event PropertyChangedEventHandler? PropertyChanged;

        protected virtual void OnPropertyChanged([CallerMemberName] string? propertyName = null)
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
