<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210145535 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Create users and todos. IDs are UUIDs made in PHP and todo keys come from App\\Todo\\TodoCreator: no sequence, identity column or trigger.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE todos (id UUID NOT NULL, number INT NOT NULL, todo_key VARCHAR(32) NOT NULL, title VARCHAR(255) NOT NULL, description TEXT DEFAULT NULL, completed_at TIMESTAMP(0) WITH TIME ZONE DEFAULT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, updated_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, owner_id UUID NOT NULL, PRIMARY KEY (id))');
        $this->addSql('CREATE UNIQUE INDEX uniq_todos_owner_number ON todos (owner_id, number)');
        $this->addSql('CREATE UNIQUE INDEX uniq_todos_owner_key ON todos (owner_id, todo_key)');
        $this->addSql('CREATE INDEX IDX_CD8262557E3C61F9 ON todos (owner_id)');
        $this->addSql('CREATE TABLE users (id UUID NOT NULL, username VARCHAR(32) NOT NULL, username_canonical VARCHAR(32) NOT NULL, password VARCHAR(255) NOT NULL, last_todo_number INT NOT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, PRIMARY KEY (id))');
        $this->addSql('CREATE UNIQUE INDEX UNIQ_1483A5E992FC23A8 ON users (username_canonical)');
        $this->addSql('ALTER TABLE todos ADD CONSTRAINT FK_CD8262557E3C61F9 FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE NOT DEFERRABLE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE todos DROP CONSTRAINT FK_CD8262557E3C61F9');
        $this->addSql('DROP TABLE todos');
        $this->addSql('DROP TABLE users');
    }
}
