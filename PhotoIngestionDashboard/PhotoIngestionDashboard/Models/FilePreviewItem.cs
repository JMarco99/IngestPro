using Avalonia.Media;
using Avalonia.Media.Imaging;
using System.ComponentModel;
using System.Runtime.CompilerServices;

namespace PhotoIngestionDashboard.Models
{
    public class FilePreviewItem : INotifyPropertyChanged
    {
        private string _filePath = string.Empty;
        private Bitmap? _thumbnail;
        private string _shotType = "None";
        private SolidColorBrush _highlightColor = new SolidColorBrush(Colors.White);
        private bool _isSelected;

        public string FilePath
        {
            get => _filePath;
            set
            {
                _filePath = value;
                OnPropertyChanged();
            }
        }

        public Bitmap? Thumbnail
        {
            get => _thumbnail;
            set
            {
                _thumbnail = value;
                OnPropertyChanged();
            }
        }

        public string ShotType
        {
            get => _shotType;
            set
            {
                _shotType = value;
                OnPropertyChanged();
            }
        }

        public SolidColorBrush HighlightColor
        {
            get => _highlightColor;
            set
            {
                _highlightColor = value;
                OnPropertyChanged();
            }
        }

        public bool IsSelected
        {
            get => _isSelected;
            set
            {
                _isSelected = value;
                OnPropertyChanged();
            }
        }

        public event PropertyChangedEventHandler? PropertyChanged;

        protected virtual void OnPropertyChanged([CallerMemberName] string? propertyName = null)
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
