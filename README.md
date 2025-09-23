How to run the application

Due to the incorporation of JSON files in this web application, it is
necessary to serve these files via a web server to circumvent Cross-
Origin Resource Sharing (CORS) policy errors. After downloading the
code directory, please complete the following steps to open the web
application:

• 1. To use the demo data, unzip the sample data.zip file in the
game data directory.

• 2. Open a terminal and navigate to the code directory.

• 3. Start a web server by executing the following command:
python3 -m http.server

• 4. Start a modern browser and navigate to localhost:8000.

• 5. The web application should open in the browser.

The web application will work initially with the example data, which
consists of the 2013/2014 season of the New Jersey Devils.

To use the full data set, the file Data.zip can be downloaded from
Google Drive: https://drive.google.com/file/d/1KsPQjBuGBbuGlEMGf2FZ14kTxYcK3qQ1/view

Unzip the file in the code directory. It should replace all the
files in the directories game data and boxscores.

I assume in the steps above that Python 3 is installed.