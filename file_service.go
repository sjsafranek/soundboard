package main

import (
	"os"
	"errors"
	"path/filepath"
	"encoding/base64"
	"fmt"
	"net/http"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type FileService struct{}

func (service *FileService) UploadFile() (string, error) {
	app := application.Get()
	
	// Open native file picker
	path, err := app.Dialog.OpenFile().
		SetTitle("Select Audio File").
		AddFilter("Audio Files", "*.mp3;*.wav;*.ogg;*.flac;*.m4a").
		PromptForSingleSelection()
	
	if nil != err {
		return "", err
	}
	
	// User cancelled
	if "" == path {
		return "", nil
	}

	// 'path' is a real filesystem path to the cached copy
	data, err := os.ReadFile(path)
	if nil != err {
		return "", err
	}
		
	filename := filepath.Base(path)
	return service.saveData(filename, data)
}

func (service *FileService) saveData(filename string, data []byte) (string, error) {
	dir, _ := getAppDataDir("SoundBoard")
	savePath := filepath.Join(dir, filename)
    return savePath, os.WriteFile(savePath, data, 0644)
}

func (service *FileService) GetFiles() ([]string, error) {
	dir, _ := getAppDataDir("SoundBoard")
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}

	var files []string
	for _, entry := range entries {
		if !entry.IsDir() {
			files = append(files, entry.Name())
		}
	}
	return files, nil
}

// func (service *FileService) GetFile(filename string) ([]byte, error) {
func (service *FileService) GetFile(filename string) (string, error) {
	files, err := service.GetFiles()
	if nil != err {
		return "", err
	}
	for _, file := range files {
		if file == filename {
			dir, _ := getAppDataDir("SoundBoard")
			path := filepath.Join(dir, file)
			return service.GetAudioBase64(path)
		}
	}
	return "", errors.New("Not Found");
}

// GetAudioBase64 reads an audio file and returns it as a Data URI string
func (service *FileService) GetAudioBase64(filePath string) (string, error) {
	data, err := os.ReadFile(filePath)
	if err != nil {
		return "", fmt.Errorf("failed to read file: %w", err)
	}

	// Automatically detect MIME type (e.g., "audio/mpeg", "audio/wav", "audio/ogg")
	mimeType := http.DetectContentType(data)
	
	// Encode bytes to Base64
	encoded := base64.StdEncoding.EncodeToString(data)

	// Return formatted Data URI ready for HTML <audio> or JS Audio()
	return fmt.Sprintf("data:%s;base64,%s", mimeType, encoded), nil
}


/**
 * This resolves to the standard location on each operating system:
 *   - Windows. %AppData%\<AppName>
 *   - macOS. ~/Library/Application Support/<AppName>
 *   - Linux. ~/.config/<AppName> (or $XDG_CONFIG_HOME/<AppName>)
 */
func getAppDataDir(appName string) (string, error) {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}

	appDir := filepath.Join(configDir, appName)
	
	// Ensure the directory exists
	err = os.MkdirAll(appDir, 0755)
	if err != nil {
		return "", err
	}

	return appDir, nil
}