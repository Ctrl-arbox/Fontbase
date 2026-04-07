package fontbase

import "embed"

//go:embed index.gotpl
var IndexTemplate string

//go:embed login.gotpl
var LoginTemplate string

//go:embed static
var StaticFiles embed.FS
